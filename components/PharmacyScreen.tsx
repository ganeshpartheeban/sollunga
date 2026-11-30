"use client";
import { useEffect, useMemo, useState } from "react";
import type { Visit } from "@/lib/types";
import { usePoll } from "./usePoll";
import { Big, Card, Freshness, Loading, Shell } from "./ui";

const WHEN: Record<string, string> = { morning: "Morning", afternoon: "Afternoon", night: "Night" };

export function PharmacyScreen() {
  const { data, error, updatedAt } = usePoll<{ version: number; visits: Visit[] }>("/api/visits", 1500);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const ready = useMemo(() => (data?.visits ?? []).filter((v) => v.status === "prescribed"), [data]);
  const done = useMemo(() => (data?.visits ?? []).filter((v) => v.status === "dispensed"), [data]);
  // A second tap within a few seconds confirms; a mis-tap just times out.
  useEffect(() => { if (!confirming) return; const t = setTimeout(() => setConfirming(null), 5000); return () => clearTimeout(t); }, [confirming]);

  const dispense = async (id: string) => {
    if (confirming !== id) { setConfirming(id); return; }
    setConfirming(null);
    setBusy(id);
    try { await fetch(`/api/visits/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "dispense" }) }); }
    catch { /* the poll shows the truth either way */ }
    finally { setBusy(null); }
  };

  return (
    <Shell title="Pharmacy" screen="pharmacy desktop" wide>
      <Freshness error={error} updatedAt={updatedAt} />
      <h2 className="text-sm uppercase tracking-wider text-stone-600 mb-2">To dispense</h2>
      {!data && !error && <Loading what="prescriptions" />}
      {data && ready.length === 0 && <p className="text-stone-700">✓ Nothing waiting. Prescriptions appear here the moment the doctor taps confirm.</p>}
      <div className="grid md:grid-cols-2 gap-4">
        {ready.map((v) => (
          <Card key={v.id}>
            <div className="flex items-center justify-between">
              <span className="text-5xl font-bold tabular-nums">{v.token}</span>
              <span className="text-lg text-stone-800">{v.fields.name}{v.fields.age ? `, ${v.fields.age}` : ""}</span>
            </div>
            {v.prescription?.diagnosis && <p className="text-base text-stone-600 mt-1">{v.prescription.diagnosis}</p>}
            <table className="w-full text-base mt-3">
              <thead className="text-stone-600 text-left text-sm"><tr><th scope="col">Medicine</th><th scope="col">Strength</th><th scope="col">Dose</th><th scope="col">When</th><th scope="col">Days</th></tr></thead>
              <tbody>
                {v.prescription?.medicines.map((m, i) => (
                  <tr key={i} className="border-t border-stone-100">
                    <td className="py-1.5 font-medium">{m.name}</td><td>{m.strength || "—"}</td><td>{m.dose || "—"}</td>
                    <td>{m.timesOfDay.map((t) => WHEN[t] ?? t).join(", ")}{m.food && m.food !== "any" ? `, ${m.food} food` : ""}</td><td>{m.durationDays ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {v.prescription?.advice && <p className="text-base text-stone-700 mt-2">{v.prescription.advice}</p>}
            <Big tone={confirming === v.id ? "danger" : "accent"} className="mt-3 w-full" disabled={busy === v.id} onClick={() => dispense(v.id)}>
              {confirming === v.id ? `Tap again to confirm token ${v.token} dispensed` : "Dispensed"}
            </Big>
          </Card>
        ))}
      </div>
      {done.length > 0 && (
        <>
          <h2 className="text-sm uppercase tracking-wider text-stone-600 mt-8 mb-2">Dispensed today</h2>
          <ul className="text-base text-stone-700 flex flex-wrap gap-2">{done.map((v) => <li key={v.id} className="px-3 py-1 rounded-lg bg-white border border-stone-200">#{v.token} {v.fields.name}</li>)}</ul>
        </>
      )}
    </Shell>
  );
}
