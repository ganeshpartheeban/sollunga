import type { NextRequest } from "next/server";
import { allow } from "./ratelimit";
import { FIELD_KEYS, type Fields } from "./types";

// Shared guards for the API routes: JSON that is really an object, bodies with a size cap,
// strings cut to a sane length, and a per-client rate limit. Bad input is a 400, never a 500.

export const bad = (error: string, status = 400) => Response.json({ error }, { status });

export const clientIp = (req: NextRequest) =>
  (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "lan";

/** A 429 when this client has gone over `perMinute` calls in this group, else null. */
export function limited(req: NextRequest, group: string, perMinute: number): Response | null {
  if (allow(`${group}:${clientIp(req)}`, perMinute)) return null;
  return Response.json({ error: "too many requests, slow down" }, { status: 429, headers: { "retry-after": "10" } });
}

export async function readJson<T extends object>(req: NextRequest, maxBytes = 256_000): Promise<{ body: T } | { res: Response }> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return { res: bad("body too large", 413) };
  try {
    const j: unknown = await req.json();
    if (!j || typeof j !== "object" || Array.isArray(j)) return { res: bad("expected a JSON object") };
    return { body: j as T };
  } catch {
    return { res: bad("invalid JSON") };
  }
}

/** A trimmed string cut at `max`, or "" for anything that is not a string. */
export const str = (x: unknown, max: number): string => (typeof x === "string" ? x.trim().slice(0, max) : "");

/** Only the known registration fields, each a short string or null. */
export function cleanFields(x: unknown): Fields {
  const o = (x && typeof x === "object" && !Array.isArray(x) ? x : {}) as Record<string, unknown>;
  return Object.fromEntries(FIELD_KEYS.map((k) => [k, str(o[k], 200) || null])) as Fields;
}
