"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LANGS, getStrings, langMeta } from "@/lib/i18n";
import type { FieldKey, Fields, IntakeResult, Lang, Medicine, Visit } from "@/lib/types";
import { command, languageFromSpeech, yesNo } from "@/lib/voicewords";
import { AutoVoice } from "./AutoVoice";
import { HoldToSpeak, MicIcon } from "./HoldToSpeak";
import { useListener, wordCount, type ListenState, type SpeechResult } from "./useSpeech";
import { useSpeak } from "./useSpeak";
import { usePoll } from "./usePoll";
import { Big, Card, Shell, Spoken, useStatus } from "./ui";
import { medicineSentence, formatDateLocal } from "@/lib/summary";

// The patient screen runs hands-free: it speaks, then listens until the patient stops talking,
// then answers. One touch arms the microphone (browsers require it); after that nothing needs
// touching. ?kiosk=1 is the reception tablet: it greets the next patient by itself, never links
// out to the staff screens, and forgets the previous patient when it resets.
type Phase = "lang" | "intake" | "followup" | "readback" | "fix" | "token" | "called" | "room" | "summary" | "done" | "staff";
const MAX_QUESTIONS = 3;
const SESSION_KEY = "sollunga.patient";
const LISTENABLE: Phase[] = ["lang", "intake", "followup", "fix", "readback", "room", "summary"];
// Reception tablet: how long a finished screen stays before the next patient is greeted.
const KIOSK_RESET: Partial<Record<Phase, number>> = { token: 30000, staff: 30000, done: 20000 };
const KIOSK_IDLE_MS = 120000;
const MID_PHASES: Phase[] = ["intake", "followup", "readback", "fix"];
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
  const [, setFailures] = useState(0);
  const [numberFail, setNumberFail] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [visitId, setVisitId] = useState<string | null>(null);
  const [demos, setDemos] = useState<{ id: string; lang: Lang; title: string; story: string }[]>([]);
  const [kiosk, setKiosk] = useState(false);
  const [secure, setSecure] = useState(true);
  // Hands-free by default. ?touch=1 (or the switch on screen) gives hold-to-speak for a loud hall.
  const [handsFree, setHandsFree] = useState(true);
  const [armed, setArmed] = useState(false);
  const [turn, setTurn] = useState(0);
  const [holdToken, setHoldToken] = useState(false);
  const silences = useRef(0);
  const summaryListens = useRef(0);
  const answered = useRef<string | null>(null);
  // Bumped whenever the screen changes course (staff, start over, new language) so a slow
  // request that comes back afterwards is ignored instead of pulling the screen back.
  const gen = useRef(0);
  const status = useStatus();
  const serverStt = status?.stt === "sarvam";
  const topKey = (status?.topLangs ?? []).join(",");
  const top = useMemo<Lang[]>(() => (topKey ? (topKey.split(",") as Lang[]) : []), [topKey]);
  const greetLangs = useMemo<Lang[]>(() => (top.length ? top : (["hi", "en"] as Lang[])).slice(0, 2), [top]);

  const s = getStrings(lang);
  const meta = langMeta(lang);
  const { speak, stop, unlock, speaking, unavailable: noVoiceOut } = useSpeak(lang);
  const L = useListener({
    lang: phase === "lang" ? "unknown" : lang,
    locale: phase === "lang" ? "en-IN" : meta.bcp47,
    serverStt,
    voiceIn: phase === "lang" ? true : meta.voiceIn,
  });
  const canListen = (serverStt || phase === "lang" || meta.voiceIn) && L.error === null;
  const { data: visit, error: visitError } = usePoll<Visit>(visitId ? `/api/visits/${visitId}` : null, 1500);

  // Survive a refresh on a phone: remember language, phase and visit. The kiosk never restores,
  // so the next patient never sees the previous one's token.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const q = new URLSearchParams(window.location.search);
        const k = q.has("kiosk");
        setKiosk(k);
        if (q.has("touch")) setHandsFree(false);
        setSecure(window.isSecureContext);
        const raw = k ? null : sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          const j = JSON.parse(raw) as { lang: Lang; visitId: string | null; phase: Phase };
          if (j.visitId) { setLang(j.lang); setVisitId(j.visitId); setPhase(j.phase === "lang" ? "token" : j.phase); }
        }
      } catch { /* ignore */ }
    }, 0);
    fetch("/api/demo").then((r) => r.json()).then(setDemos).catch(() => {});
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (kiosk) return;
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ lang, visitId, phase })); } catch { /* ignore */ }
  }, [lang, visitId, phase, kiosk]);
  // The page speaks the patient's language: screen readers and the tab title follow it.
  useEffect(() => {
    const root = document.documentElement;
    const inLang = phase !== "lang";
    root.lang = inLang ? meta.bcp47 : "en";
    root.dir = inLang && meta.rtl ? "rtl" : "ltr";
    document.title = inLang ? `${s.appName} · ${s.appNameLatin}` : "Sollunga";
    return () => { root.lang = "en"; root.dir = "ltr"; };
  }, [phase, s, meta]);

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
    gen.current++;
    L.clearError();
    setLang(l);
    setPhase("intake");
    silences.current = 0; setFailures(0); setNumberFail(0);
    setNotice(getStrings(l).intro);
    void speak(getStrings(l).intro, { lang: l });
  };
  // unlock() runs inside the tap, before any await, so iOS lets the audio element play later.
  const onPick = async (l: Lang) => { unlock(); const ok = await L.arm(); setArmed(ok); pickLang(l); };
  const startShift = async () => { unlock(); const ok = await L.arm(); setArmed(ok); if (ok) void greet(); };
  const rearm = async () => { unlock(); L.clearError(); const ok = await L.arm(); setArmed(ok); setTurn((t) => t + 1); };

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

  const toStaff = () => {
    gen.current++;
    L.abort();
    const st = phase === "lang" ? getStrings(greetLangs[0]) : s;
    setPhase("staff");
    setNotice(st.staffComing);
    void speak(st.staffComing, { lang: phase === "lang" ? greetLangs[0] : lang });
  };

  const askNext = async (missing: FieldKey[], askedSoFar: number) => {
    const next = missing[0];
    if (!next || askedSoFar >= MAX_QUESTIONS) { setPhase("readback"); return; }
    setQueue(missing);
    setPhase("followup");
    const q = s.questions[next] + ((next === "phone" || next === "age") && numberFail >= 2 ? " " + s.digitByDigit : "");
    await say(q);
  };

  const onIntake = async (r: SpeechResult) => {
    if (busy) return;
    if (tooShort(r)) return onFail();
    const g = gen.current;
    setBusy(true);
    try {
      const out = await postIntake({ transcript: r.text, lang, mode: "new" });
      if (g !== gen.current) return;
      setStory(r.text);
      setFields(out.fields);
      setStoryEn(out.storyEn);
      setReadback(out.readback);
      setFailures(0);
      if (out.missing.length) await askNext(out.missing, 0);
      else setPhase("readback");
    } catch { if (g === gen.current) await say(s.didntCatch); } finally { setBusy(false); }
  };

  const onAnswer = async (r: SpeechResult) => {
    const key = queue[0];
    if (!key || busy) return;
    if (tooShort(r, 1)) return onFail();
    const g = gen.current;
    setBusy(true);
    try {
      const out = await postIntake({ transcript: r.text, lang, prior: fields, answerTo: key, mode: "answer", story });
      if (g !== gen.current) return;
      const isNumber = key === "age" || key === "phone";
      const got = out.fields[key];
      if (isNumber && (!got || !/\d/.test(got))) {
        const nf = numberFail + 1; setNumberFail(nf); setFailures((f) => f + 1);
        // Two misses: ask digit by digit. Three: keep the words as said and move on; the doctor sees them.
        if (nf < 3) {
          setFields(out.fields);
          await say(s.didntCatch + " " + (nf >= 2 ? s.digitByDigit : ""));
          return;
        }
      } else setNumberFail(0);
      setFields(out.fields);
      setStoryEn(out.storyEn);
      setReadback(out.readback);
      setStory((st) => st + " " + r.text);
      const n = asked + 1; setAsked(n);
      const rest = out.missing.filter((k) => k !== key);
      if (rest.length && n < MAX_QUESTIONS) await askNext(rest, n);
      else setPhase("readback");
    } catch { if (g === gen.current) await say(s.didntCatch); } finally { setBusy(false); }
  };

  useEffect(() => { if (phase === "readback" && readback) { const t = setTimeout(() => say(readback), 0); return () => clearTimeout(t); } }, [phase, readback]); // eslint-disable-line react-hooks/exhaustive-deps

  const onFix = async (r: SpeechResult) => {
    if (busy) return;
    if (tooShort(r, 1)) return onFail();
    const g = gen.current;
    setBusy(true);
    try {
      const out = await postIntake({ transcript: r.text, lang, prior: fields, mode: "fix", story });
      if (g !== gen.current) return;
      setFields(out.fields); setStoryEn(out.storyEn); setReadback(out.readback);
      setStory((st) => st + " " + r.text);
      setPhase("readback");
    } catch { if (g === gen.current) await say(s.didntCatch); } finally { setBusy(false); }
  };

  const confirm = async () => {
    if (!fields || busy) return;
    const g = gen.current;
    setBusy(true);
    try {
      const res = await fetch("/api/visits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, fields, story, storyEn }) });
      if (!res.ok) throw new Error("visit");
      const v = (await res.json()) as Visit;
      if (g !== gen.current) return;
      setVisitId(v.id);
      setHoldToken(false);
      setPhase("token");
      await say(`${s.tokenIs(v.token)} ${s.pleaseSit}`);
    } catch { if (g === gen.current) await say(s.didntCatch); } finally { setBusy(false); }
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
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/visits/${visitId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "enter" }) });
      if (!res.ok) throw new Error("enter");
      setPhase("room");
    } catch { await say(s.didntCatch); } finally { setBusy(false); }
  };

  const onPatientSay = async (r: SpeechResult) => {
    if (busy) return;
    if (tooShort(r, 1)) return onFail();
    const id = lastDoctor(visit)?.id ?? null;
    setBusy(true);
    try {
      const res = await fetch(`/api/visits/${visitId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "message", from: "patient", text: r.text, audio: r.audio }) });
      if (!res.ok) throw new Error("message");
      answered.current = id; // only a delivered answer closes the doctor's question
    } catch { await say(s.didntCatch); } finally { setBusy(false); }
  };

  const slower = async () => {
    const p = visit?.prescription; if (!p) return;
    for (const m of p.medicines) { await speak(medicineSentence(m, lang), { slow: true }); await new Promise((r) => setTimeout(r, 400)); }
  };

  const startOver = useCallback(() => {
    gen.current++;
    stop();
    L.abort();
    L.clearError();
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    setVisitId(null); setFields(null); setStory(""); setStoryEn(null); setReadback(""); setQueue([]); setAsked(0); setFailures(0); setNumberFail(0); setNotice(null); setHoldToken(false);
    lastStatus.current = null; lastMsg.current = null; answered.current = null; summaryListens.current = 0; silences.current = 0;
    setPhase("lang");
  }, [stop, L]);
  // The store was wiped (container restart) while a phone remembered its visit: begin again.
  useEffect(() => {
    if (visitError !== "not found") return;
    const t = setTimeout(startOver, 0);
    return () => clearTimeout(t);
  }, [visitError, startOver]);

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
        const yn = yesNo(r.text, lang);
        if (yn === "yes") await confirm();
        else if (yn === "no") { setPhase("fix"); await say(s.fixPrompt); }
        else await say(s.sayYesOrNo);
        break;
      }
      case "room": await onPatientSay(r); break;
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
    const ms = KIOSK_RESET[phase] ?? 0;
    if (!ms || (phase === "token" && holdToken)) return;
    const t = setTimeout(() => { startOver(); void greet(); }, ms);
    return () => clearTimeout(t);
  }, [kiosk, phase, holdToken, startOver, greet]);
  // ...and if a mid-visit screen sits untouched (a walked-away patient), reset it too.
  useEffect(() => {
    if (!kiosk || !MID_PHASES.includes(phase)) return;
    const t = setTimeout(() => { startOver(); void greet(); }, KIOSK_IDLE_MS);
    return () => clearTimeout(t);
  }, [kiosk, phase, turn, busy, speaking, notice, startOver, greet]);

  const onTap = async () => {
    if (!armed) { unlock(); const ok = await L.arm(); setArmed(ok); if (ok && phase === "lang") void greet(); return; }
    if (speaking) stop();
    else L.abort();
    setTurn((t) => t + 1);
  };

  const voiceLabels = { listening: s.listening, thinking: s.processing, speaking: s.appName, tapToTalk: s.tapToStart, typeHint: s.typeHint, send: s.send, noVoiceIn: s.noVoiceIn, tryAgain: s.tapToStart };
  const voiceProps = {
    mode: (handsFree ? "auto" : "hold") as "auto" | "hold",
    auto: { state: L.state, speaking, armed, interim: L.interim, level: L.level, canListen, labels: voiceLabels, onTap, onRetry: rearm },
    hold: { lang, locale: meta.bcp47, serverStt, voiceIn: meta.voiceIn, labels: { hold: s.hold, listening: s.listening, typeHint: s.typeHint, send: s.send, noSpeech: s.noSpeech, noVoiceIn: s.noVoiceIn, thinking: s.processing } },
    disabled: busy,
    onToggle: () => { L.abort(); stop(); setHandsFree((h) => !h); },
  };
  const nextPatient = () => { startOver(); void greet(); };
  const staffBar = (label: string) => (
    <div className="sticky bottom-0 -mx-4 px-4 py-3 mt-4 bg-background/95 border-t border-stone-200">
      <Big tone="danger" className="w-full min-h-16" onClick={toStaff}><span aria-hidden="true">🆘</span> {label}</Big>
    </div>
  );

  // ---- render --------------------------------------------------------------
  if (phase === "lang") {
    // The hospital's own languages first (SOLLUNGA_LANGS), then all 22 scheduled languages and English by speakers.
    const ordered = [...top.map((c) => LANGS.find((l) => l.code === c)!).filter(Boolean), ...LANGS.filter((l) => !top.includes(l.code))];
    const demoLangs = new Set(demos.map((d) => d.lang));
    const voiceInSet = new Set(status?.voiceIn ?? LANGS.filter((l) => l.voiceIn).map((l) => l.code));
    const g0 = getStrings(greetLangs[0]), g1 = getStrings(greetLangs[1] ?? "en");
    return (
      <Shell title="Patient" screen={kiosk ? "reception tablet · hands-free" : "phone"} kiosk={kiosk}>
        <div className="flex flex-col gap-4 pt-4">
          {!secure && (
            <Card className="border-amber-300 bg-amber-50 text-amber-950">
              <p className="font-semibold">The microphone needs https or localhost.</p>
              <p className="text-sm mt-1">This page is open over plain http on a network address, so the browser will not allow the microphone. Open it on the computer that runs it (http://localhost), or put the app behind https. Typing still works.</p>
            </Card>
          )}
          {kiosk && !armed ? (
            <button type="button" onClick={startShift} className="hold-btn bg-accent text-white rounded-2xl min-h-48 px-4 py-6 flex flex-col items-center justify-center gap-3 active:scale-[0.98]">
              <MicIcon className="w-14 h-14" />
              <span className="text-3xl font-semibold">{g0.tapToStart}</span>
              <span className="text-xl opacity-90">{g1.tapToStart}</span>
            </button>
          ) : (
            <>
              <p className="text-center text-stone-800 text-lg">{g0.sayLanguage}</p>
              <p className="text-center text-stone-600">{g1.sayLanguage}</p>
              {armed && (
                <AutoVoice state={L.state} speaking={speaking} armed={armed} interim={L.interim} level={L.level} canListen={canListen}
                  labels={{ ...voiceLabels, speaking: "Sollunga", tapToTalk: g0.tapToStart, noVoiceIn: g0.noSpeech, tryAgain: g0.tapToStart }} onTap={onTap} onRetry={rearm}
                  onSubmit={(r) => { const l = languageFromSpeech(r.text); if (l) pickLang(l); }} />
              )}
              {!armed && L.error && (
                <Card className="border-red-200 bg-red-50">
                  <p className="text-lg text-stone-900">{g0.noSpeech}</p>
                  <p className="text-sm text-stone-700 mt-1">{g1.noSpeech}</p>
                  <button type="button" onClick={rearm} className="mt-3 min-h-12 px-5 rounded-xl bg-stone-900 text-white font-semibold">{g0.tapToStart}</button>
                </Card>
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
                <span className="text-sm opacity-80" dir="ltr">{l.english}{voiceInSet.has(l.code) ? " · 🎤" : ""}{!kiosk && demoLangs.has(l.code) ? " · ✎" : ""}</span>
              </button>
            ))}
          </div>
          <p className="text-sm text-stone-600 text-center">🎤 this device can listen in that language{!kiosk ? " · ✎ has a sample story" : ""} · others: type, or staff types for you</p>
          {staffBar(g0.callStaff)}
        </div>
      </Shell>
    );
  }

  const kioskWait = kiosk && (phase === "token" || phase === "done" || phase === "staff");
  return (
    <Shell brand={s.appName} title={s.appNameLatin} screen={`${meta.english} · ${meta.label}`} kiosk={kiosk}>
      <div className="flex flex-col gap-4" lang={meta.bcp47} dir={meta.rtl ? "rtl" : "ltr"}>
        <div role="status" aria-live="polite">
          {notice && (
            <Card className={`border-amber-200 bg-amber-50/60 ${speaking ? "ring-2 ring-accent/40" : ""}`}>
              <Spoken text={notice} />
              <button type="button" onClick={() => speak(notice)} className="mt-3 min-h-12 px-4 rounded-xl bg-white border border-stone-300 text-base text-stone-900"><span aria-hidden="true">🔊</span> {s.repeat}</button>
              {noVoiceOut && <p className="mt-3 text-lg text-stone-800"><span aria-hidden="true">🔇</span> {s.noVoiceOut}</p>}
            </Card>
          )}
        </div>

        {phase === "intake" && (
          <>
            <VoiceInput {...voiceProps} onSubmit={onIntake} />
            {demos.length > 0 && (
              <details className="text-sm text-stone-600">
                <summary className="cursor-pointer min-h-11 flex items-center">Sample stories (for evaluators without a key)</summary>
                <div className="flex flex-col gap-2 mt-2">
                  {demos.filter((d) => d.lang === lang).map((d) => (
                    <button key={d.id} type="button" disabled={busy} className="text-left rounded-xl border border-stone-200 bg-white px-3 py-3 disabled:opacity-50" onClick={() => onIntake({ text: d.story, confidence: null, audio: null })}>
                      <span className="font-medium text-stone-800">{d.title}</span><br /><span className="text-stone-600">{d.story}</span>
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
            <p className="text-sm text-stone-600">{asked + 1} / {MAX_QUESTIONS}</p>
            <VoiceInput {...voiceProps} onSubmit={onAnswer} />
          </>
        )}

        {phase === "readback" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Big tone="ok" onClick={confirm} disabled={busy} className="h-20 text-xl"><span aria-hidden="true">✓</span> {s.yes}</Big>
              <Big tone="light" onClick={() => { setPhase("fix"); say(s.fixPrompt); }} disabled={busy} className="h-20 text-xl"><span aria-hidden="true">✗</span> {s.fix}</Big>
            </div>
            <VoiceInput {...voiceProps} onSubmit={route} />
          </>
        )}

        {phase === "fix" && <VoiceInput {...voiceProps} onSubmit={onFix} />}

        {phase === "staff" && <Big tone="light" onClick={startOver}>{s.startOver}</Big>}

        {(phase === "token" || phase === "called") && visit && (
          <Card className="text-center py-8">
            <p className="text-stone-600 text-sm uppercase tracking-wider">Token</p>
            <p className="text-8xl font-bold tabular-nums text-stone-900">{visit.token}</p>
            {phase === "called" && visit.room && (
              <>
                <p className="mt-4 text-2xl text-accent font-semibold">→ {visit.room}</p>
                <Big tone="accent" onClick={enterRoom} disabled={busy} className="mt-6 w-full">{s.imWithDoctor}</Big>
              </>
            )}
            {kiosk && phase === "token" && (
              holdToken ? (
                <Big tone="accent" onClick={nextPatient} className="mt-6 w-full">{s.noted}</Big>
              ) : (
                <>
                  <div className="mt-6 h-2 rounded-full bg-stone-200 overflow-hidden" aria-hidden="true"><div className="countdown h-full bg-accent" style={{ animationDuration: `${KIOSK_RESET.token! / 1000}s` }} /></div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <Big tone="light" onClick={() => setHoldToken(true)}><span aria-hidden="true">⏸</span> {s.moreTime}</Big>
                    <Big tone="accent" onClick={nextPatient}><span aria-hidden="true">✓</span> {s.noted}</Big>
                  </div>
                </>
              )
            )}
          </Card>
        )}

        {phase === "room" && visit && (
          <>
            <div className="flex flex-col gap-2">
              {visit.messages.length === 0 && <p className="text-stone-700">{s.waitDoctor}</p>}
              {visit.messages.map((m) => (
                <div key={m.id} className={`rounded-2xl px-4 py-3 ${m.from === "doctor" ? "bg-white border border-stone-200" : "bg-accent-soft/60 self-end"}`}>
                  {m.from === "doctor" ? (
                    <>
                      <p className="text-xs text-stone-600 mb-1">{s.doctorAsks}</p>
                      <p className="text-xl">{m.translated ?? m.text}</p>
                      {m.translated === null && lang !== "en" && <p className="text-xs text-stone-600 mt-1">{s.translationMissing}</p>}
                    </>
                  ) : (
                    <p className="text-lg">{m.text}</p>
                  )}
                </div>
              ))}
            </div>
            <VoiceInput {...voiceProps} record onSubmit={onPatientSay} />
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
              <Big tone="accent" onClick={() => speak(visit.prescription!.summaryLocal || "")}><span aria-hidden="true">🔊</span> {s.repeat}</Big>
              <Big tone="light" onClick={slower}>{s.slower}</Big>
            </div>
            {phase === "summary" && <p className="text-sm text-stone-600 text-center">{s.sayRepeatOrSlower}</p>}
            {phase === "summary" && <VoiceInput {...voiceProps} onSubmit={route} />}
            <Card className="text-center">
              <p className="text-stone-600 text-sm">{s.showPharmacy}</p>
              <p className="text-5xl font-bold tabular-nums">{visit.token}</p>
              {phase === "done" && <p className="mt-3 text-emerald-800 font-medium">✓ {s.medsReady}</p>}
            </Card>
            {phase === "done" && <Big tone="light" onClick={startOver}>{s.startOver}</Big>}
          </>
        )}

        {kioskWait && phase !== "token" && (
          <div className="h-2 rounded-full bg-stone-200 overflow-hidden" aria-hidden="true"><div className="countdown h-full bg-accent" style={{ animationDuration: `${(KIOSK_RESET[phase] ?? 20000) / 1000}s` }} /></div>
        )}
        {phase !== "staff" && staffBar(s.callStaff)}
      </div>
    </Shell>
  );
}

type VoiceInputProps = {
  mode: "auto" | "hold";
  auto: { state: ListenState; speaking: boolean; armed: boolean; interim: string; level: number; canListen: boolean; labels: React.ComponentProps<typeof AutoVoice>["labels"]; onTap: () => void; onRetry: () => void };
  hold: { lang: Lang; locale: string; serverStt: boolean; voiceIn: boolean; labels: React.ComponentProps<typeof HoldToSpeak>["labels"] };
  disabled?: boolean;
  record?: boolean;
  onToggle: () => void;
  onSubmit: (r: SpeechResult) => void;
};

/** Hands-free panel or hold-to-speak button, with a switch between them for loud halls. */
function VoiceInput({ mode, auto, hold, disabled, record, onToggle, onSubmit }: VoiceInputProps) {
  return (
    <div className="flex flex-col gap-2">
      {mode === "auto"
        ? <AutoVoice {...auto} disabled={disabled} onSubmit={onSubmit} />
        : <HoldToSpeak {...hold} record={record} disabled={disabled} onSubmit={onSubmit} />}
      <button type="button" onClick={onToggle} className="self-end min-h-12 px-4 rounded-xl border border-stone-300 bg-white text-sm text-stone-800">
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
          {m.nameLocal && <p className="text-sm text-stone-600">{m.name}</p>}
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
