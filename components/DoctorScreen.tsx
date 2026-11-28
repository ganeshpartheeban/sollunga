"use client";
import { useMemo, useState } from "react";
import { FIELD_KEYS, type Medicine, type Prescription, type TimeOfDay, type Visit } from "@/lib/types";
import { FIELD_LABELS, langMeta } from "@/lib/i18n";
import { DEMO_DICTATION } from "@/lib/demo";
import { usePoll } from "./usePoll";
import { HoldToSpeak } from "./HoldToSpeak";
import { Big, Card, Shell, useStatus } from "./ui";

const EN = { hold: "Hold to speak", listening: "Listening…", typeHint: "or dictate here with Wispr Flow", send: "Send", noSpeech: "No voice input in this browser. Dictate into the box." };
type Draft = Omit<Prescription, "reviewDate"> & { source?: string };
const emptyDraft = (): Draft => ({ diagnosis: "", medicines: [], advice: "", reviewDays: null });
const emptyMed = (): Medicine => ({ name: "", strength: "", dose: "", frequency: "once a day", timesOfDay: ["morning"], food: "any", durationDays: null, inCommonList: false });

export function DoctorScreen() {
  const { data } = usePoll<{ version: number; visits: Visit[] }>("/api/visits", 1500);
  const [selected, setSelected] = useState<string | null>(null);
  const [room, setRoom] = useState(3);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [dictation, setDictation] = useState("");
  const [busy, setBusy] = useState(false);
  const status = useStatus();
  const serverStt = status?.stt === "sarvam";
  const visits = useMemo(() => (data?.visits ?? []).filter((v) => v.status !== "dispensed"), [data]);

  const selectedId = selected ?? visits[0]?.id ?? null;
  const visitSel = visits.find((v) => v.id === selectedId) ?? null;
  const [draftFor, setDraftFor] = useState<string | null>(null);
  if (visitSel && draftFor !== visitSel.id) { setDraftFor(visitSel.id); setDraft(emptyDraft()); setDictation(""); }
  const visit = visitSel;

  const patch = async (action: Record<string, unknown>) => {
    if (!visit) return;
    setBusy(true);
    try { await fetch(`/api/visits/${visit.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(action) }); }
    finally { setBusy(false); }
  };

  const onDictate = async (text: string) => {
    if (!text.trim()) return;
    setDictation(text);
    setBusy(true);
    try {
      const r = await fetch("/api/prescription", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ dictation: text }) });
      const d = (await r.json()) as Draft;
      setDraft({ ...d, medicines: d.medicines?.length ? d.medicines : [emptyMed()] });
    } finally { setBusy(false); }
  };

  const confirm = async () => {
    const prescription = { ...draft, reviewDate: null, medicines: draft.medicines.filter((m) => m.name.trim()) };
    await patch({ action: "confirm", prescription });
  };

  const loadSample = async () => {
    setBusy(true);
    try { const r = await fetch("/api/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "murugan" }) }); const v = (await r.json()) as Visit; setSelected(v.id); }
    finally { setBusy(false); }
  };

  return (
    <Shell title="Doctor" screen="consulting room desktop" wide>
      <div className="grid md:grid-cols-[280px_1fr] gap-4">
        <aside className="flex flex-col gap-2">
          <h2 className="text-sm uppercase tracking-wider text-stone-500">Tokens</h2>
          {visits.length === 0 && (
            <Card className="text-sm text-stone-600">
              No patients yet. Register one on the <a className="underline" href="/patient" target="_blank">patient screen</a>, or
              <button type="button" onClick={loadSample} disabled={busy} className="ml-1 underline text-accent">load a sample patient</button>.
            </Card>
          )}
          {visits.map((v) => (
            <button key={v.id} type="button" onClick={() => setSelected(v.id)} className={`text-left rounded-xl border px-3 py-2 ${v.id === selectedId ? "border-accent bg-accent-soft/40" : "border-stone-200 bg-white"}`}>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold tabular-nums">{v.token}</span>
                <span className="text-xs uppercase tracking-wider text-stone-500">{v.status.replace("_", " ")}</span>
              </div>
              <div className="text-sm text-stone-700 truncate">{v.fields.name ?? "—"}{v.fields.age ? `, ${v.fields.age}` : ""} · {v.fields.complaint ?? "—"}</div>
              {v.redFlags.length > 0 && <div className="text-xs text-red-700 font-medium">⚠ patient said: {v.redFlags.map((f) => f.label).join(", ")}</div>}
            </button>
          ))}
        </aside>

        <section className="flex flex-col gap-4">
          {!visit ? <p className="text-stone-500">Select a token.</p> : (
            <>
              <Card>
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-sm text-stone-500">Token {visit.token} · {langMeta(visit.lang).english} · <span lang={langMeta(visit.lang).bcp47}>{langMeta(visit.lang).label}</span></p>
                    <h1 className="text-2xl font-semibold">{visit.fields.name ?? "Unnamed"}{visit.fields.age ? `, ${visit.fields.age}` : ""}{visit.fields.sex ? `, ${visit.fields.sex}` : ""}</h1>
                  </div>
                  {visit.status === "waiting" && (
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-stone-600">Room <input type="number" min={1} value={room} onChange={(e) => setRoom(Number(e.target.value))} className="w-16 rounded-lg border border-stone-300 px-2 py-1" /></label>
                      <Big tone="accent" onClick={() => patch({ action: "call", room })} disabled={busy} className="min-h-11 text-base">Call in</Big>
                    </div>
                  )}
                  {visit.status === "called" && <span className="text-accent font-medium">Called to room {visit.room}…</span>}
                </div>
                {visit.redFlags.length > 0 && (
                  <div className="mt-3 rounded-xl bg-red-50 border border-red-200 p-3 text-red-900">
                    <p className="text-xs uppercase tracking-wider font-semibold">Patient said</p>
                    {visit.redFlags.map((f, i) => <p key={i}><span className="font-medium">{f.label}:</span> “{f.quote}”</p>)}
                  </div>
                )}
                <dl className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  {FIELD_KEYS.map((k) => (
                    <div key={k} className="flex gap-2"><dt className="w-36 shrink-0 text-stone-500">{FIELD_LABELS[k]}</dt><dd className="text-stone-900">{visit.fields[k] ?? <span className="text-stone-400">—</span>}</dd></div>
                  ))}
                </dl>
                <div className="mt-4">
                  <p className="text-xs uppercase tracking-wider text-stone-500">In the patient&apos;s words</p>
                  <p className="mt-1 text-stone-900">{visit.storyEn ?? <span className="text-amber-700">English version needs a language-model key. Original below.</span>}</p>
                  {visit.lang !== "en" && <p className="mt-2 text-stone-600 text-sm">{visit.story}</p>}
                </div>
              </Card>

              {(visit.status === "called" || visit.status === "in_room") && (
                <Card>
                  <h2 className="font-semibold mb-2">In the room</h2>
                  <div className="flex flex-col gap-2 mb-3">
                    {visit.messages.map((m) => (
                      <div key={m.id} className={`rounded-xl px-3 py-2 ${m.from === "doctor" ? "bg-stone-100 self-end" : "bg-accent-soft/50"}`}>
                        {m.from === "doctor" ? <p>{m.text}</p> : (
                          <>
                            <p className="text-xs text-stone-500">Patient</p>
                            <p>{m.translated ?? <span className="text-amber-700">(translation needs a key)</span>}</p>
                            <p className="text-sm text-stone-600">{m.text}</p>
                            <Replay m={m} lang={visit.lang} />
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  <HoldToSpeak locale="en-IN" serverStt={serverStt} labels={{ ...EN, hold: "Hold to ask the patient" }} size="md" onSubmit={(r) => patch({ action: "message", from: "doctor", text: r.text })} disabled={busy} />
                </Card>
              )}

              {(visit.status === "called" || visit.status === "in_room") && (
                <Card>
                  <h2 className="font-semibold">Outcome</h2>
                  <p className="text-sm text-stone-600 mb-2">Dictate the diagnosis, medicines, advice and review. Nothing leaves this screen until you confirm.</p>
                  <HoldToSpeak locale="en-IN" serverStt={serverStt} labels={{ ...EN, hold: "Hold to dictate the outcome" }} size="md" onSubmit={(r) => onDictate(r.text)} disabled={busy} />
                  <button type="button" onClick={() => onDictate(DEMO_DICTATION)} className="mt-2 text-xs text-stone-500 underline">use sample dictation</button>
                  {dictation && <p className="mt-2 text-sm text-stone-600 italic">“{dictation}”</p>}

                  {(draft.medicines.length > 0 || draft.diagnosis) && (
                    <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); confirm(); }}>
                      <label className="text-sm">Diagnosis<input value={draft.diagnosis} onChange={(e) => setDraft({ ...draft, diagnosis: e.target.value })} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" /></label>
                      <div className="flex flex-col gap-2">
                        {draft.medicines.map((m, i) => (
                          <MedRow key={i} m={m} onChange={(nm) => setDraft({ ...draft, medicines: draft.medicines.map((x, j) => (j === i ? nm : x)) })} onRemove={() => setDraft({ ...draft, medicines: draft.medicines.filter((_, j) => j !== i) })} />
                        ))}
                        <button type="button" onClick={() => setDraft({ ...draft, medicines: [...draft.medicines, emptyMed()] })} className="self-start text-sm text-accent underline">+ add medicine</button>
                      </div>
                      <label className="text-sm">Advice<textarea value={draft.advice} onChange={(e) => setDraft({ ...draft, advice: e.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2" /></label>
                      <label className="text-sm">Review in (days)<input type="number" min={0} value={draft.reviewDays ?? ""} onChange={(e) => setDraft({ ...draft, reviewDays: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-28 rounded-lg border border-stone-300 px-3 py-2" /></label>
                      <Big tone="accent" className="self-end" disabled={busy || (!draft.diagnosis && !draft.medicines.some((m) => m.name))}>Confirm prescription</Big>
                    </form>
                  )}
                </Card>
              )}

              {visit.status === "prescribed" && visit.prescription && (
                <Card className="border-emerald-200 bg-emerald-50/50">
                  <p className="font-semibold text-emerald-900">✓ Confirmed. Sent to the patient&apos;s screen and the pharmacy.</p>
                  <p className="text-sm text-stone-700 mt-1">{visit.prescription.diagnosis} · {visit.prescription.medicines.map((m) => `${m.name} ${m.strength}`).join(", ")}</p>
                  <p className="text-sm text-stone-600 mt-2">{visit.prescription.summaryLocal}</p>
                </Card>
              )}
            </>
          )}
        </section>
      </div>
    </Shell>
  );
}

function Replay({ m, lang }: { m: Visit["messages"][number]; lang: Visit["lang"] }) {
  const play = () => {
    const src = m.audio ?? `/api/tts?lang=${lang}&text=${encodeURIComponent(m.text)}`;
    new Audio(src).play().catch(() => {});
  };
  return <button type="button" onClick={play} className="text-xs text-accent underline">▶ replay {m.audio ? "audio" : "(spoken original)"}</button>;
}

const TIMES: TimeOfDay[] = ["morning", "afternoon", "night"];
function MedRow({ m, onChange, onRemove }: { m: Medicine; onChange: (m: Medicine) => void; onRemove: () => void }) {
  const inp = "rounded-lg border border-stone-300 px-2 py-1 text-sm";
  return (
    <div className={`rounded-xl border p-3 flex flex-wrap gap-2 items-end ${m.name && !m.inCommonList ? "border-amber-400 bg-amber-50/60" : "border-stone-200"}`}>
      <label className="text-xs flex-1 min-w-40">Medicine<input value={m.name} onChange={(e) => onChange({ ...m, name: e.target.value })} className={`${inp} w-full mt-1`} /></label>
      <label className="text-xs w-24">Strength<input value={m.strength} onChange={(e) => onChange({ ...m, strength: e.target.value })} className={`${inp} w-full mt-1`} /></label>
      <label className="text-xs w-24">Dose<input value={m.dose} onChange={(e) => onChange({ ...m, dose: e.target.value })} className={`${inp} w-full mt-1`} /></label>
      <label className="text-xs w-28">Frequency<input value={m.frequency} onChange={(e) => onChange({ ...m, frequency: e.target.value })} className={`${inp} w-full mt-1`} /></label>
      <fieldset className="text-xs"><legend>Time</legend>
        <div className="flex gap-2 mt-1">{TIMES.map((t) => (
          <label key={t} className="flex items-center gap-1"><input type="checkbox" checked={m.timesOfDay.includes(t)} onChange={(e) => onChange({ ...m, timesOfDay: e.target.checked ? [...m.timesOfDay, t] : m.timesOfDay.filter((x) => x !== t) })} />{t}</label>
        ))}</div>
      </fieldset>
      <label className="text-xs">Food<select value={m.food} onChange={(e) => onChange({ ...m, food: e.target.value as Medicine["food"] })} className={`${inp} mt-1 block`}><option value="before">before</option><option value="after">after</option><option value="any">any</option></select></label>
      <label className="text-xs w-20">Days<input type="number" min={0} value={m.durationDays ?? ""} onChange={(e) => onChange({ ...m, durationDays: e.target.value ? Number(e.target.value) : null })} className={`${inp} w-full mt-1`} /></label>
      <button type="button" onClick={onRemove} className="text-xs text-stone-500 underline">remove</button>
      {m.name && !m.inCommonList && <p className="w-full text-xs text-amber-800">Not in the list of fifty common generics. Check the spelling before you confirm.</p>}
    </div>
  );
}
