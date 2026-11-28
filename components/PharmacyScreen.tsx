"use client";
import { useMemo, useState } from "react";
import type { Visit } from "@/lib/types";
import { usePoll } from "./usePoll";
import { Big, Card, Shell } from "./ui";

export function PharmacyScreen() {
  const { data } = usePoll<{ version: number; visits: Visit[] }>("/api/visits", 1500);
  const [busy, setBusy] = useState<string | null>(null);
  const ready = useMemo(() => (data?.visits ?? []).filter((v) => v.status === "prescribed"), [data]);
  const done = useMemo(() => (data?.visits ?? []).filter((v) => v.status === "dispensed"), [data]);

  const dispense = async (id: string) => {
    setBusy(id);
    try { await fetch(`/api/visits/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "dispense" }) }); }
    finally { setBusy(null); }
  };

  return (
    <Shell title="Pharmacy" screen="pharmacy desktop" wide>
      <h2 className="text-sm uppercase tracking-wider text-stone-500 mb-2">To dispense</h2>
      {ready.length === 0 && <p className="text-stone-500">Nothing confirmed yet. Prescriptions appear here the moment the doctor taps confirm.</p>}
      <div className="grid md:grid-cols-2 gap-4">
        {ready.map((v) => (
          <Card key={v.id}>
            <div className="flex items-center justify-between">
              <span className="text-4xl font-bold tabular-nums">{v.token}</span>
              <span className="text-stone-700">{v.fields.name}{v.fields.age ? `, ${v.fields.age}` : ""}</span>
            </div>
            <p className="text-sm text-stone-500 mt-1">{v.prescription?.diagnosis}</p>
            <table className="w-full text-sm mt-3">
              <thead className="text-stone-500 text-left"><tr><th>Medicine</th><th>Strength</th><th>Dose</th><th>When</th><th>Days</th></tr></thead>
              <tbody>
                {v.prescription?.medicines.map((m, i) => (
                  <tr key={i} className="border-t border-stone-100">
                    <td className="py-1 font-medium">{m.name}</td><td>{m.strength}</td><td>{m.dose}</td>
                    <td>{m.timesOfDay.join(", ")}{m.food !== "any" ? `, ${m.food} food` : ""}</td><td>{m.durationDays ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {v.prescription?.advice && <p className="text-sm text-stone-600 mt-2">{v.prescription.advice}</p>}
            <Big tone="accent" className="mt-3 w-full" disabled={busy === v.id} onClick={() => dispense(v.id)}>Dispensed</Big>
          </Card>
        ))}
      </div>
      {done.length > 0 && (
        <>
          <h2 className="text-sm uppercase tracking-wider text-stone-500 mt-8 mb-2">Dispensed today</h2>
          <ul className="text-sm text-stone-600 flex flex-wrap gap-2">{done.map((v) => <li key={v.id} className="px-2 py-1 rounded-lg bg-white border border-stone-200">#{v.token} {v.fields.name}</li>)}</ul>
        </>
      )}
    </Shell>
  );
}
