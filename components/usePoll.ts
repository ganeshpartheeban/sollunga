"use client";
import { useEffect, useRef, useState } from "react";

// Live updates from the one shared record without a socket: a light poll that pauses in
// background tabs and survives a dropped wifi for a moment.
export function usePoll<T>(url: string | null, intervalMs = 1500) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (!url) return;
      if (document.visibilityState === "visible") {
        try {
          const r = await fetch(url, { cache: "no-store" });
          if (r.ok) { setData((await r.json()) as T); setError(null); }
          else if (r.status === 404) setError("not found");
        } catch { setError("offline"); }
      }
      if (alive) timer.current = setTimeout(tick, intervalMs);
    };
    tick();
    return () => { alive = false; if (timer.current) clearTimeout(timer.current); };
  }, [url, intervalMs]);

  return { data, error, setData };
}
