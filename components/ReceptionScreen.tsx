"use client";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import type { Visit } from "@/lib/types";
import { usePoll } from "./usePoll";
import { Card, Shell } from "./ui";

export function ReceptionScreen() {
  const { data } = usePoll<{ version: number; visits: Visit[] }>("/api/visits", 1500);
  const visits = useMemo(() => data?.visits ?? [], [data]);
  const flags = useMemo(() => visits.filter((v) => v.redFlags.length && !v.redFlagAck && v.status !== "dispensed"), [visits]);
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => { QRCode.toDataURL(`${window.location.origin}/patient`, { margin: 1, width: 220 }).then(setQr).catch(() => {}); }, []);

  const ack = (id: string) => fetch(`/api/visits/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "ack_redflag" }) });
  const by = (s: Visit["status"]) => visits.filter((v) => v.status === s);

  return (
    <Shell title="Reception" screen="token board" wide>
      {flags.map((v) => (
        <div key={v.id} role="alert" className="mb-4 rounded-2xl bg-red-600 text-white p-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider opacity-80">Patient said · token {v.token}</p>
            {v.redFlags.map((f, i) => <p key={i} className="text-lg"><span className="font-semibold">{f.label}</span> — “{f.quote}”</p>)}
            <p className="text-xs opacity-80 mt-1">Not a diagnosis. Please look at the patient now.</p>
          </div>
          <button type="button" onClick={() => ack(v.id)} className="shrink-0 rounded-xl bg-white text-red-700 font-semibold px-4 py-2">Seen</button>
        </div>
      ))}
      <div className="grid md:grid-cols-[1fr_260px] gap-4">
        <div className="grid sm:grid-cols-3 gap-4">
          <Board title="Waiting" items={by("waiting")} />
          <Board title="Called" items={by("called")} accent />
          <Board title="With doctor" items={by("in_room")} />
          <Board title="At pharmacy" items={by("prescribed")} />
          <Board title="Done" items={by("dispensed")} muted />
        </div>
        <Card className="text-center">
          <p className="text-sm text-stone-600">Patient on their own phone</p>
          {qr && // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="QR code to the patient screen" className="mx-auto mt-2 rounded-lg" width={220} height={220} />}
          <a href="/patient?kiosk=1" className="block mt-3 text-accent underline">Start hands-free on this tablet</a>
          <p className="text-xs text-stone-500 mt-3">The tablet speaks and listens by itself in any of the 22 scheduled languages or English: one touch starts the shift, then every patient just talks. Staff can still type for a patient in the box under the mic.</p>
        </Card>
      </div>
    </Shell>
  );
}

function Board({ title, items, accent, muted }: { title: string; items: Visit[]; accent?: boolean; muted?: boolean }) {
  return (
    <Card className={accent ? "border-accent" : muted ? "opacity-70" : ""}>
      <p className="text-xs uppercase tracking-wider text-stone-500">{title} · {items.length}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((v) => (
          <span key={v.id} className={`px-3 py-1 rounded-xl text-2xl font-bold tabular-nums ${accent ? "bg-accent text-white" : "bg-stone-100"}`}>
            {v.token}{v.room && accent ? <span className="text-sm font-normal"> → {v.room}</span> : null}
          </span>
        ))}
        {items.length === 0 && <span className="text-stone-400">—</span>}
      </div>
    </Card>
  );
}
