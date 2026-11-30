"use client";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import type { Visit } from "@/lib/types";
import { langMeta } from "@/lib/langs";
import { usePoll } from "./usePoll";
import { Card, Freshness, Loading, Shell, useStatus } from "./ui";

export function ReceptionScreen() {
  const { data, error, updatedAt } = usePoll<{ version: number; visits: Visit[] }>("/api/visits", 1500);
  const visits = useMemo(() => data?.visits ?? [], [data]);
  const flags = useMemo(() => visits.filter((v) => v.redFlags.length && !v.redFlagAck && v.status !== "dispensed"), [visits]);
  const status = useStatus();
  const [qr, setQr] = useState<{ img: string; url: string; insecure: boolean } | null>(null);
  useEffect(() => {
    if (!status) return;
    // Phones need https (or localhost) for the microphone: prefer the configured public address.
    const base = status.publicUrl ?? window.location.origin;
    const url = `${base}/patient`;
    const insecure = !/^https:/.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(url);
    QRCode.toDataURL(url, { margin: 1, width: 220 }).then((img) => setQr({ img, url, insecure })).catch(() => {});
  }, [status]);

  const ack = (id: string) => fetch(`/api/visits/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "ack_redflag" }) }).catch(() => {});
  const by = (s: Visit["status"]) => visits.filter((v) => v.status === s);

  return (
    <Shell title="Reception" screen="token board" wide>
      <Freshness error={error} updatedAt={updatedAt} />
      {flags.map((v) => (
        <div key={v.id} role="alert" className="mb-4 rounded-2xl bg-red-700 text-white p-4 flex items-start justify-between gap-4 border-l-8 border-red-950">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider"><span role="img" aria-label="Red flag">⚠</span> Patient said · token {v.token}{v.fields.name ? ` · ${v.fields.name}` : ""} · <span lang={langMeta(v.lang).bcp47}>{langMeta(v.lang).label}</span></p>
            {v.redFlags.map((f, i) => <p key={i} className="text-lg"><span className="font-semibold">{f.label}</span> — “{f.quote}”</p>)}
            {v.storyEn && <p className="text-sm mt-1 line-clamp-2">In English: {v.storyEn}</p>}
            <p className="text-sm mt-1">Not a diagnosis. Please look at the patient now.</p>
          </div>
          <button type="button" onClick={() => ack(v.id)} className="shrink-0 min-h-12 rounded-xl bg-white text-red-800 font-semibold px-6 text-lg" aria-label={`Seen, token ${v.token}`}>Seen</button>
        </div>
      ))}
      {!data && !error && <Loading />}
      <div className="grid md:grid-cols-[1fr_260px] gap-4">
        <div className="grid sm:grid-cols-3 gap-4">
          <Board title="Waiting" items={by("waiting")} />
          <Board title="Called" items={by("called")} accent />
          <Board title="With doctor" items={by("in_room")} />
          <Board title="At pharmacy" items={by("prescribed")} />
          <Board title="Done" items={by("dispensed")} muted />
        </div>
        <Card className="text-center order-first md:order-none">
          <p className="text-sm text-stone-600">Patient on their own phone</p>
          {qr && // eslint-disable-next-line @next/next/no-img-element
          <img src={qr.img} alt="QR code to the patient screen" className="mx-auto mt-2 rounded-lg" width={220} height={220} />}
          {qr && <p className="text-xs text-stone-600 mt-1 break-all">{qr.url}</p>}
          {qr?.insecure && <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 mt-2">Phones can type here but not talk: browsers allow the microphone only on https or localhost. Set SOLLUNGA_PUBLIC_URL to an https address (a tunnel works).</p>}
          <a href="/patient?kiosk=1" className="mt-3 inline-flex items-center justify-center min-h-12 w-full rounded-xl bg-stone-900 text-white font-semibold px-4">Start hands-free on this tablet</a>
          <p className="text-xs text-stone-600 mt-3">One touch arms the microphone for the whole shift. The tablet then greets each patient and listens by itself, in any of the 22 scheduled languages or English. Staff can still type for a patient in the box under the mic. Add <code>&amp;touch=1</code> for hold-to-speak in a loud hall.</p>
        </Card>
      </div>
    </Shell>
  );
}

function Board({ title, items, accent, muted }: { title: string; items: Visit[]; accent?: boolean; muted?: boolean }) {
  return (
    <Card className={accent ? "border-accent" : muted ? "opacity-70" : ""}>
      <p className="text-xs uppercase tracking-wider text-stone-600">{title} · {items.length}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((v) => (
          <span key={v.id} className={`px-3 py-1 rounded-xl text-2xl font-bold tabular-nums ${accent ? "bg-accent text-white" : "bg-stone-100"}`} title={v.fields.name ?? undefined}>
            {v.token}{v.room && accent ? <span className="text-sm font-normal"> → {v.room}</span> : null}
          </span>
        ))}
        {items.length === 0 && <span className="text-stone-500">{title === "Waiting" ? "✓ nobody waiting" : "—"}</span>}
      </div>
    </Card>
  );
}
