"use client";
import { useEffect, useRef, useState } from "react";

// Live updates from the one shared record without a socket: a light poll that pauses in
// background tabs and survives a dropped wifi for a moment. `error` is "offline" while the
// server cannot be reached and `updatedAt` is when the data was last fresh, so a screen can
// say "showing old data" instead of looking live.
export function usePoll<T>(url: string | null, intervalMs = 1500) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    if (!url) {
      // Forget the old record (a new patient must never see the previous token).
      const t = setTimeout(() => { setData(null); setError(null); setUpdatedAt(null); }, 0);
      return () => clearTimeout(t);
    }
    const tick = async () => {
      if (document.visibilityState === "visible") {
        try {
          const r = await fetch(url, { cache: "no-store" });
          if (!alive) return;
          if (r.ok) { setData((await r.json()) as T); setError(null); setUpdatedAt(Date.now()); }
          else if (r.status === 404) setError("not found");
        } catch { if (alive) setError("offline"); }
      }
      if (alive) timer.current = setTimeout(tick, intervalMs);
    };
    tick();
    return () => { alive = false; if (timer.current) clearTimeout(timer.current); };
  }, [url, intervalMs]);

  return { data, error, updatedAt, setData };
}
