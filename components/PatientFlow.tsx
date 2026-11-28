"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LANGS, getStrings, langMeta } from "@/lib/i18n";
import type { FieldKey, Fields, IntakeResult, Lang, Medicine, Visit } from "@/lib/types";
import { command, languageFromSpeech, yesNo } from "@/lib/voicewords";
import { AutoVoice } from "./AutoVoice";
import { HoldToSpeak } from "./HoldToSpeak";
import { useListener, wordCount, type ListenState, type SpeechResult } from "./useSpeech";
import { useSpeak } from "./useSpeak";
import { usePoll } from "./usePoll";
import { Big, Card, Shell, Spoken, useStatus } from "./ui";
import { medicineSentence, formatDateLocal } from "@/lib/summary";

// The patient screen runs hands-free: it speaks, then listens until the patient stops talking,
// then answers. One touch arms the microphone (browsers require it); after that nothing needs
// touching. ?kiosk=1 is the reception tablet: it greets the next patient by itself.
type Phase = "lang" | "intake" | "followup" | "readback" | "fix" | "token" | "called" | "room" | "summary" | "done" | "staff";
const MAX_QUESTIONS = 3;
const SESSION_KEY = "sollunga.patient";
const LISTENABLE: Phase[] = ["lang", "intake", "followup", "fix", "readback", "room", "summary"];
const lastDoctor = (v: Visit | null | undefined) => (v ? [...v.messages].reverse().find((m) => m.from === "doctor") ?? null : null);

export function PatientFlow() {
  const [lang, setLang] = useState<Lang>("hi");
  const [phase, setPhase] = useState<Phase>("lang");
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Fields | null>(null);
  const [story, setStory] = useState("");
  const [storyEn, setStoryEn] = useState<string | null>(null);
  const [readback, setReadback] = useState("");
  const [queue, setQueue] = useState<FieldKey[]>([]);
  const [asked, setAsked] = useState(0);
  const [failures, setFailures] = useState(0);
  const [numberFail, setNumberFail] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [visitId, setVisitId] = useState<string | null>(null);
  const [demos, setDemos] = useState<{ id: string; lang: Lang; title: string; story: string }[]>([]);
  const [kiosk, setKiosk] = useState(false);
  // Hands-free by default. ?touch=1 (or the switch on screen) gives hold-to-speak for a loud hall.
  const [handsFree, setHandsFree] = useState(true);
  const [armed, setArmed] = useState(false);
  const [turn, setTurn] = useState(0);
  const silences = useRef(0);
  const summaryListens = useRef(0);
  const answered = useRef<string | null>(null);
  const status = useStatus();
  const serverStt = status?.stt === "sarvam";
  const top = status?.topLangs ?? [];
  const greetLangs: Lang[] = (top.length ? top : (["hi", "en"] as Lang[])).slice(0, 2);

  const s = getStrings(lang);
  const meta = langMeta(lang);
  const { speak, stop, speaking, unavailable: noVoiceOut } = useSpeak(lang);
  const L = useListener({
    lang: phase === "lang" ? "unknown" : lang,
    locale: phase === "lang" ? "en-IN" : meta.bcp47,
    serverStt,
    voiceIn: phase === "lang" ? true : meta.voiceIn,
  });
  const canListen = (serverStt || phase === "lang" || meta.voiceIn) && L.error !== "no-recognizer" && L.error !== "not-allowed" && L.error !== "audio-capture";
  const { data: visit } = usePoll<Visit>(visitId ? `/api/visits/${visitId}` : null, 1500);

  // Survive a refresh on the tablet: remember language, phase and visit.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const q = new URLSearchParams(window.location.search);
        setKiosk(q.has("kiosk"));
        if (q.has("touch")) setHandsFree(false);
        const raw = sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          const j = JSON.parse(raw) as { lang: Lang; visitId: string | null; phase: Phase };
          if (j.visitId) { setLang(j.lang); setVisitId(j.visitId); setPhase(j.phase === "lang" ? "token" : j.phase); }
        }
      } catch { /* ignore */ }
    }, 0);
    void t;
    fetch("/api/demo").then((r) => r.json()).then(setDemos).catch(() => {});
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ lang, visitId, phase })); } catch { /* ignore */ }
  }, [lang, visitId, phase]);
  useEffect(() => { document.title = phase === "lang" ? "Sollunga" : `${s.appName} · ${s.appNameLatin}`; }, [phase, s]);

  const say = useCallback((text: string, l?: Lang) => { setNotice(text); return speak(text, { lang: l }); }, [speak]);

  // ---- greeting and language ------------------------------------------------
  const greet = useCallback(async () => {
    setBusy(true);
    try {
      setNotice(getStrings(greetLangs[0]).sayLanguage);
      for (const g of greetLangs) await speak(getStrings(g).sayLanguage, { lang: g });
    } finally { setBusy(false); }
  }, [greetLangs, speak]);

  const pickLang = (l: Lang) => {
    setLang(l);
    setPhase("intake");
    silences.current = 0; setFailures(0);
    setNotice(getStrings(l).intro);
    void speak(getStrings(l).intro, { lang: l });
  };
  const onPick = async (l: Lang) => { const ok = await L.arm(); setArmed(ok); pickLang(l); };
  const startShift = async () => { const ok = await L.arm(); setArmed(ok); if (ok) void greet(); };

  const tooShort = (r: SpeechResult, min = 3) => wordCount(r.text) < min || (r.confidence !== null && r.confidence < 0.4);

  const postIntake = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/intake", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error("intake");
    return (await res.json()) as IntakeResult;
  };

  const onFail = async () => {
    setFailures((n) => n + 1);
    await say(s.didntCatch);
  };

  const toStaff = () => { setPhase("staff"); void say(s.staffComing); };

  const askNext = async (missing: FieldKey[], askedSoFar: number) => {
    const next = missing[0];
    if (!next || askedSoFar >= MAX_QUESTIONS) { setPhase("readback"); return; }
    setQueue(missing);
    setPhase("followup");
    const q = s.questions[next] + ((next === "phone" || next === "age") && numberFail >= 2 ? " " + s.digitByDigit : "");
    await say(q);
  };

  const onIntake = async (r: SpeechResult) => {
    if (tooShort(r)) return onFail();
    setBusy(true);
    try {
      const out = await postIntake({ transcript: r.text, lang, mode: "new" });
      setStory(r.text);
      setFields(out.fields);
      setStoryEn(out.storyEn);
      setReadback(out.readback);
      setFailures(0);
      if (out.missing.length) await askNext(out.missing, 0);
      else setPhase("readback");
    } catch { await say(s.didntCatch); } finally { setBusy(false); }
  };

  const onAnswer = async (r: SpeechResult) => {
    const key = queue[0];
    if (!key) return;
    if (tooShort(r, 1)) return onFail();
    setBusy(true);
    try {
      const out = await postIntake({ transcript: r.text, lang, prior: fields, answerTo: key, mode: "answer", story });
      const isNumber = key === "age" || key === "phone";
      const got = out.fields[key];
      if (isNumber && (!got || !/\d/.test(got))) {
        const nf = numberFail + 1; setNumberFail(nf);
        setFields(out.fields);
        await say(s.didntCatch + " " + (nf >= 2 ? s.digitByDigit : ""));
        return;
      }
      setNumberFail(0);
      setFields(out.fields);
      setStoryEn(out.storyEn);
      setReadback(out.readback);
      setStory((st) => st + " " + r.text);
      const n = asked + 1; setAsked(n);
      const rest = out.missing.filter((k) => k !== key);
      if (rest.length && n < MAX_QUESTIONS) await askNext(rest, n);
      else setPhase("readback");
    } catch { await say(s.didntCatch); } finally { setBusy(false); }
  };

  useEffect(() => { if (phase === "readback" && readback) { const t = setTimeout(() => say(readback), 0); return () => clearTimeout(t); } }, [phase, readback]); // eslint-disable-line react-hooks/exhaustive-deps

  const onFix = async (r: SpeechResult) => {
    if (tooShort(r, 1)) return onFail();
    setBusy(true);
    try {
      const out = await postIntake({ transcript: r.text, lang, prior: fields, mode: "fix", story });
      setFields(out.fields); setStoryEn(out.storyEn); setReadback(out.readback);
      setStory((st) => st + " " + r.text);
      setPhase("readback");
    } catch { await say(s.didntCatch); } finally { setBusy(false); }
  };

  const confirm = async () => {
    if (!fields) return;
    setBusy(true);
    try {
      const res = await fetch("/api/visits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, fields, story, storyEn }) });
      const v = (await res.json()) as Visit;
      setVisitId(v.id);
      setPhase("token");
      await say(`${s.tokenIs(v.token)} ${s.pleaseSit}`);
    } finally { setBusy(false); }
  };

  // ---- waiting, room, summary --------------------------------------------
  const lastStatus = useRef<string | null>(null);
  const lastMsg = useRef<string | null>(null);
  useEffect(() => {
    if (!visit) return;
    const t = setTimeout(() => {
    if (visit.status !== lastStatus.current) {
      lastStatus.current = visit.status;
      if (visit.status === "called" && visit.room) { setPhase("called"); say(s.goToRoom(visit.token, visit.room)); }
      if (visit.status === "in_room" && phase !== "room") setPhase("room");
      if (visit.status === "prescribed" && visit.prescription) { setPhase("summary"); summaryListens.current = 0; say(visit.prescription.summaryLocal || ""); }
      if (visit.status === "dispensed") { setPhase("done"); say(s.medsReady); }
    }
    const last = lastDoctor(visit);
    if (last && last.id !== lastMsg.current) {
      lastMsg.current = last.id;
      if (visit.status === "in_room" || visit.status === "called") say(last.translated ?? last.text);
    }
    }, 0);
    return () => clearTimeout(t);
  }, [visit]); // eslint-disable-line react-hooks/exhaustive-deps

  const enterRoom = async () => {
    await fetch(`/api/visits/${visitId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "enter" }) });
    setPhase("room");
  };

  const onPatientSay = async (r: SpeechResult) => {
    if (tooShort(r, 1)) return onFail();
    setBusy(true);
    try {
      await fetch(`/api/visits/${visitId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "message", from: "patient", text: r.text, audio: r.audio }) });
    } finally { setBusy(false); }
  };

  const slower = async () => {
    const p = visit?.prescription; if (!p) return;
    for (const m of p.medicines) { await speak(medicineSentence(m, lang), { slow: true }); await new Promise((r) => setTimeout(r, 400)); }
  };

  const startOver = useCallback(() => {
    stop();
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    setVisitId(null); setFields(null); setStory(""); setStoryEn(null); setReadback(""); setQueue([]); setAsked(0); setFailures(0); setNumberFail(0); setNotice(null);
    lastStatus.current = null; lastMsg.current = null; answered.current = null; summaryListens.current = 0; silences.current = 0;
    setPhase("lang");
  }, [stop]);

  // ---- the hands-free loop ---------------------------------------------------
  const currentPrompt = (): string | null => {
    switch (phase) {
      case "intake": return s.intro;
      case "followup": return queue[0] ? s.questions[queue[0]] : null;
      case "fix": return s.fixPrompt;
      case "readback": return readback;
      case "room": { const m = lastDoctor(visit); return m ? m.translated ?? m.text : null; }
      case "summary": return s.sayRepeatOrSlower;
      default: return null;
    }
  };

  const onSilence = () => {
    const n = ++silences.current;
    if (n >= 6) { if (kiosk) { startOver(); void greet(); } else { setArmed(false); setNotice(s.tapToStart); } return; }
    if (n % 2 === 0) { if (phase === "lang") void greet(); else { const p = currentPrompt(); if (p) void say(p); else setTurn((t) => t + 1); } }
    else setTurn((t) => t + 1);
  };

  const route = async (r: SpeechResult) => {
    switch (phase) {
      case "lang": { const l = languageFromSpeech(r.text); if (l) pickLang(l); else onSilence(); break; }
      case "intake": { if (wordCount(r.text) <= 3 && command(r.text) === "staff") return toStaff(); await onIntake(r); break; }
      case "followup": await onAnswer(r); break;
      case "fix": await onFix(r); break;
      case "readback": {
        const yn = yesNo(r.text);
        if (yn === "yes") await confirm();
        else if (yn === "no") { setPhase("fix"); await say(s.fixPrompt); }
        else await say(s.sayYesOrNo);
        break;
      }
      case "room": { answered.current = lastDoctor(visit)?.id ?? null; await onPatientSay(r); break; }
      case "summary": {
        const c = command(r.text);
        if (c === "repeat") await speak(visit?.prescription?.summaryLocal || "");
        else if (c === "slower") await slower();
        else if (c === "staff") toStaff();
        else { summaryListens.current++; setTurn((t) => t + 1); }
        break;
      }
    }
  };

  const doctorMsgId = lastDoctor(visit)?.id ?? null;
  useEffect(() => {
    if (!handsFree || !armed || speaking || busy || !LISTENABLE.includes(phase) || !canListen) return;
    if (phase === "room" && (!doctorMsgId || doctorMsgId === answered.current)) return;
    if (phase === "summary" && summaryListens.current >= 4) return;
    let live = true;
    (async () => {
      const r = await L.listen("auto", { record: phase === "room", noSpeechMs: phase === "lang" ? 10000 : 7000 });
      if (!live) return;
      if (!r || !r.text.trim()) { onSilence(); return; }
      silences.current = 0;
      await route(r);
    })();
    return () => { live = false; L.abort(); };
  }, [handsFree, armed, speaking, busy, phase, turn, canListen, doctorMsgId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reception tablet: after a token, a staff call or the end of a visit, greet the next patient.
  useEffect(() => {
    if (!kiosk) return;
    const ms = phase === "token" ? 15000 : phase === "staff" ? 30000 : phase === "done" ? 15000 : 0;
    if (!ms) return;
    const t = setTimeout(() => { startOver(); void greet(); }, ms);
    return () => clearTimeout(t);
  }, [kiosk, phase, startOver, greet]);

  const onTap = async () => {
    if (!armed) { const ok = await L.arm(); setArmed(ok); if (ok && phase === "lang") void greet(); return; }
    if (speaking) stop();
    else L.abort();
    setTurn((t) => t + 1);
  };

  const voiceLabels = { listening: s.listening, thinking: s.processing, speaking: s.appName, tapToTalk: s.tapToStart, typeHint: s.typeHint, send: s.send, noVoiceIn: s.noVoiceIn };
  const voiceProps = {
    mode: (handsFree ? "auto" : "hold") as "auto" | "hold",
    auto: { state: L.state, speaking, armed, interim: L.interim, level: L.level, canListen, labels: voiceLabels, onTap },
    hold: { lang, locale: meta.bcp47, serverStt, voiceIn: meta.voiceIn, labels: { hold: s.hold, listening: s.listening, typeHint: s.typeHint, send: s.send, noSpeech: s.noSpeech, noVoiceIn: s.noVoiceIn, thinking: s.processing } },
    disabled: busy,
    onToggle: () => { L.abort(); stop(); setHandsFree((h) => !h); },
  };
  const staffButton = <Big tone="light" onClick={toStaff}>{s.callStaff}</Big>;

  // ---- render --------------------------------------------------------------
  if (phase === "lang") {
    // The hospital's own languages first (SOLLUNGA_LANGS), then all 22 scheduled languages and English by speakers.
    const ordered = [...top.map((c) => LANGS.find((l) => l.code === c)!).filter(Boolean), ...LANGS.filter((l) => !top.includes(l.code))];
    const demoLangs = new Set(demos.map((d) => d.lang));
    const voiceInSet = new Set(status?.voiceIn ?? LANGS.filter((l) => l.voiceIn).map((l) => l.code));
    const g0 = getStrings(greetLangs[0]), g1 = getStrings(greetLangs[1] ?? "en");
    return (
      <Shell title="Patient" screen={kiosk ? "reception tablet · hands-free" : "phone"}>
        <div className="flex flex-col gap-4 pt-4">
          {kiosk && !armed ? (
            <button type="button" onClick={startShift} className="hold-btn bg-stone-900 text-white rounded-2xl min-h-40 px-4 py-6 flex flex-col items-center justify-center gap-2 active:scale-[0.98]">
              <span className="text-3xl font-semibold">{g0.tapToStart}</span>
              <span className="text-xl opacity-80">{g1.tapToStart}</span>
              <span className="text-xs opacity-60 mt-2">one touch arms the microphone for the whole shift</span>
            </button>
          ) : (
            <>
              <p className="text-center text-stone-700 text-lg">{g0.sayLanguage}</p>
              <p className="text-center text-stone-500">{g1.sayLanguage}</p>
              {armed && (
                <AutoVoice state={L.state} speaking={speaking} armed={armed} interim={L.interim} level={L.level} canListen={canListen}
                  labels={{ ...voiceLabels, speaking: "Sollunga", tapToTalk: g0.tapToStart }} onTap={onTap}
                  onSubmit={(r) => { const l = languageFromSpeech(r.text); if (l) pickLang(l); }} />
              )}
            </>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ordered.map((l, i) => (
              <button
                key={l.code}
                type="button"
                onClick={() => onPick(l.code)}
                lang={l.bcp47}
                dir={l.rtl ? "rtl" : "ltr"}
                className={`min-h-24 rounded-2xl px-3 py-3 flex flex-col items-center justify-center gap-1 active:scale-[0.98] transition ${i < top.length ? "bg-stone-900 text-white" : "bg-white border border-stone-200/80 text-stone-900"}`}
              >
                <span className="text-2xl font-semibold leading-tight">{l.label}</span>
                <span className="text-xs opacity-70" dir="ltr">{l.english}{voiceInSet.has(l.code) ? " · 🎤" : ""}{demoLangs.has(l.code) ? " · ✎" : ""}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-stone-500 text-center">🎤 this device can listen in that language · ✎ has a sample story · others: type, or staff types for you</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell brand={s.appName} title={s.appNameLatin} screen={`${meta.english} · ${meta.label}`}>
      <div className="flex flex-col gap-4" lang={meta.bcp47} dir={meta.rtl ? "rtl" : "ltr"}>
        {notice && (
          <Card className={`border-amber-200 bg-amber-50/60 ${speaking ? "ring-2 ring-accent/40" : ""}`}>
            <Spoken text={notice} />
            <button type="button" onClick={() => speak(notice)} className="mt-2 text-sm text-accent underline underline-offset-4">🔊 {s.repeat}</button>
            {noVoiceOut && <p className="mt-2 text-sm text-stone-600">🔇 {s.noVoiceOut}</p>}
          </Card>
        )}

        {phase === "intake" && (
          <>
            <VoiceInput {...voiceProps} onSubmit={onIntake} />
            {(failures >= 2 || !canListen) && staffButton}
            {demos.length > 0 && (
              <details className="text-sm text-stone-500">
                <summary className="cursor-pointer">Sample stories (for evaluators without a key)</summary>
                <div className="flex flex-col gap-2 mt-2">
                  {demos.filter((d) => d.lang === lang).map((d) => (
                    <button key={d.id} type="button" className="text-left rounded-xl border border-stone-200 bg-white px-3 py-2" onClick={() => onIntake({ text: d.story, confidence: null, audio: null })}>
                      <span className="font-medium text-stone-800">{d.title}</span><br /><span className="text-stone-500">{d.story}</span>
                    </button>
                  ))}
                  {demos.filter((d) => d.lang === lang).length === 0 && (
                    <span>No sample in this language. Samples exist in {[...new Set(demos.map((d) => langMeta(d.lang).english))].join(", ")}.</span>
                  )}
                </div>
              </details>
            )}
          </>
        )}

        {phase === "followup" && (
          <>
            <p className="text-sm text-stone-500">{asked + 1} / {MAX_QUESTIONS}</p>
            <VoiceInput {...voiceProps} onSubmit={onAnswer} />
            {(failures >= 2 || !canListen) && staffButton}
          </>
        )}

        {phase === "readback" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Big tone="accent" onClick={confirm} disabled={busy} className="h-20">{s.yes}</Big>
              <Big tone="light" onClick={() => { setPhase("fix"); say(s.fixPrompt); }} disabled={busy} className="h-20">{s.fix}</Big>
            </div>
            <VoiceInput {...voiceProps} onSubmit={route} />
          </>
        )}

        {phase === "fix" && <VoiceInput {...voiceProps} onSubmit={onFix} />}

        {phase === "staff" && <Big tone="light" onClick={startOver}>{s.startOver}</Big>}

        {(phase === "token" || phase === "called") && visit && (
          <Card className="text-center py-8">
            <p className="text-stone-500 text-sm uppercase tracking-wider">Token</p>
            <p className="text-8xl font-bold tabular-nums text-stone-900">{visit.token}</p>
            {phase === "called" && visit.room && (
              <>
                <p className="mt-4 text-2xl text-accent font-semibold">→ {visit.room}</p>
                <Big tone="accent" onClick={enterRoom} className="mt-6 w-full">{s.imWithDoctor}</Big>
              </>
            )}
            {kiosk && phase === "token" && <p className="mt-4 text-xs text-stone-500">next patient in a moment…</p>}
          </Card>
        )}

        {phase === "room" && visit && (
          <>
            <div className="flex flex-col gap-2">
              {visit.messages.length === 0 && <p className="text-stone-500">{s.waitDoctor}</p>}
              {visit.messages.map((m) => (
                <div key={m.id} className={`rounded-2xl px-4 py-3 ${m.from === "doctor" ? "bg-white border border-stone-200" : "bg-accent-soft/60 self-end"}`}>
                  {m.from === "doctor" ? (
                    <>
                      <p className="text-xs text-stone-500 mb-1">{s.doctorAsks}</p>
                      <p className="text-xl">{m.translated ?? m.text}</p>
                      {m.translated === null && lang !== "en" && <p className="text-xs text-stone-500 mt-1">{s.translationMissing}</p>}
                    </>
                  ) : (
                    <p className="text-lg">{m.text}</p>
                  )}
                </div>
              ))}
            </div>
            <VoiceInput {...voiceProps} record onSubmit={(r) => { answered.current = doctorMsgId; void onPatientSay(r); }} />
          </>
        )}

        {(phase === "summary" || phase === "done") && visit?.prescription && (
          <>
            <div className="flex flex-col gap-3">
              {visit.prescription.medicines.map((m, i) => <MedicineCard key={i} m={m} lang={lang} />)}
              {visit.prescription.advice && (
                <Card><p className="text-lg">{visit.prescription.adviceLocal || visit.prescription.advice}</p></Card>
              )}
              {visit.prescription.reviewDate && (
                <Card className="bg-accent-soft/40"><p className="text-lg">📅 {s.returnOn(formatDateLocal(visit.prescription.reviewDate, lang))}</p></Card>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Big tone="accent" onClick={() => speak(visit.prescription!.summaryLocal || "")}>🔊 {s.repeat}</Big>
              <Big tone="light" onClick={slower}>{s.slower}</Big>
            </div>
            {phase === "summary" && <p className="text-sm text-stone-500 text-center">{s.sayRepeatOrSlower}</p>}
            {phase === "summary" && <VoiceInput {...voiceProps} onSubmit={route} />}
            <Card className="text-center">
              <p className="text-stone-500 text-sm">{s.showPharmacy}</p>
              <p className="text-5xl font-bold tabular-nums">{visit.token}</p>
              {phase === "done" && <p className="mt-3 text-emerald-700 font-medium">✓ {s.medsReady}</p>}
            </Card>
            {phase === "done" && <Big tone="light" onClick={startOver}>{s.startOver}</Big>}
          </>
        )}
      </div>
    </Shell>
  );
}

type VoiceInputProps = {
  mode: "auto" | "hold";
  auto: { state: ListenState; speaking: boolean; armed: boolean; interim: string; level: number; canListen: boolean; labels: React.ComponentProps<typeof AutoVoice>["labels"]; onTap: () => void };
  hold: { lang: Lang; locale: string; serverStt: boolean; voiceIn: boolean; labels: React.ComponentProps<typeof HoldToSpeak>["labels"] };
  disabled?: boolean;
  record?: boolean;
  onToggle: () => void;
  onSubmit: (r: SpeechResult) => void;
};

/** Hands-free panel or hold-to-speak button, with a small switch between them for loud halls. */
function VoiceInput({ mode, auto, hold, disabled, record, onToggle, onSubmit }: VoiceInputProps) {
  return (
    <div className="flex flex-col gap-2">
      {mode === "auto"
        ? <AutoVoice {...auto} disabled={disabled} onSubmit={onSubmit} />
        : <HoldToSpeak {...hold} record={record} disabled={disabled} onSubmit={onSubmit} />}
      <button type="button" onClick={onToggle} className="self-end text-xs text-stone-500 underline underline-offset-4">
        {mode === "auto" ? "✋ hold-to-speak instead (loud hall)" : "🎤 hands-free"}
      </button>
    </div>
  );
}

function MedicineCard({ m, lang }: { m: Medicine; lang: Lang }) {
  const s = getStrings(lang);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xl font-semibold">{m.nameLocal || m.name}</p>
          {m.nameLocal && <p className="text-sm text-stone-500">{m.name}</p>}
          <p className="text-stone-700">{[m.strength, m.dose].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex gap-2 text-2xl" aria-label={m.timesOfDay.map((t) => s.times[t]).join(", ")}>
          {m.timesOfDay.includes("morning") && <span title={s.times.morning}>🌅</span>}
          {m.timesOfDay.includes("afternoon") && <span title={s.times.afternoon}>☀️</span>}
          {m.timesOfDay.includes("night") && <span title={s.times.night}>🌙</span>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        {m.timesOfDay.map((t) => <span key={t} className="px-2 py-0.5 rounded-full bg-stone-100">{s.times[t]}</span>)}
        {m.food !== "any" && <span className="px-2 py-0.5 rounded-full bg-amber-100">{m.food === "before" ? s.beforeFood : s.afterFood}</span>}
        {m.durationDays && <span className="px-2 py-0.5 rounded-full bg-stone-100">{s.days(m.durationDays)}</span>}
      </div>
    </Card>
  );
}
