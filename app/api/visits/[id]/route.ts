import { NextRequest } from "next/server";
import { randomUUID } from "crypto";
import { appendMessage, getVisit, publicVisit, updateVisit } from "@/lib/store";
import { llmEnabled, llmLocalize, llmTranslate } from "@/lib/llm";
import { addDays, buildSummary } from "@/lib/summary";
import { matchGeneric } from "@/lib/medicines";
import type { ChatMessage, Medicine, Prescription, TimeOfDay, Visit } from "@/lib/types";
import { bad, limited, readJson, str } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const v = getVisit(id);
  if (!v) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(publicVisit(v), { headers: { "cache-control": "no-store" } });
}

type Body = { action?: unknown; room?: unknown; from?: unknown; text?: unknown; audio?: unknown; prescription?: unknown };
const TIMES: readonly string[] = ["morning", "afternoon", "night"];
const FOODS: readonly string[] = ["before", "after", "any"];
const MAX_MESSAGES = 100;
const MAX_AUDIO = 2_100_000; // a 1.5 MB recording as a data URL

function cleanMedicine(x: unknown): Medicine | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const name = str(o.name, 120);
  if (!name) return null;
  const times = Array.isArray(o.timesOfDay) ? [...new Set(o.timesOfDay.filter((t): t is TimeOfDay => TIMES.includes(t as string)))] : [];
  const days = Math.trunc(Number(o.durationDays));
  return {
    name,
    strength: str(o.strength, 40),
    dose: str(o.dose, 80),
    frequency: str(o.frequency, 80),
    timesOfDay: times.length ? times : ["morning"],
    food: FOODS.includes(o.food as string) ? (o.food as Medicine["food"]) : "any",
    durationDays: Number.isFinite(days) && days > 0 ? Math.min(365, days) : null,
    inCommonList: matchGeneric(name).inList,
  };
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const v = getVisit(id);
  if (!v) return Response.json({ error: "not found" }, { status: 404 });
  const r = await readJson<Body>(req, 3_000_000);
  if ("res" in r) return r.res;
  const a = r.body;
  let patch: Partial<Visit> = {};

  switch (a.action) {
    case "call":
      patch = { status: "called", room: Math.min(99, Math.max(1, Math.trunc(Number(a.room)) || 1)) };
      break;
    case "enter":
      patch = { status: "in_room" };
      break;
    case "ack_redflag":
      patch = { redFlagAck: true };
      break;
    case "message": {
      const slow = limited(req, "message", 60);
      if (slow) return slow;
      const text = str(a.text, 2000);
      if (!text) return bad("empty");
      if (v.messages.length >= MAX_MESSAGES) return bad("conversation too long");
      const from = a.from === "doctor" ? "doctor" : "patient";
      const audio = typeof a.audio === "string" && a.audio.startsWith("data:audio/") && a.audio.length <= MAX_AUDIO ? a.audio : null;
      const [src, dst] = from === "doctor" ? (["en", v.lang] as const) : ([v.lang, "en"] as const);
      let translated: string | null = null;
      if (src === dst) translated = text;
      else if (llmEnabled()) { try { translated = await llmTranslate(text, src, dst); } catch { translated = null; } }
      const msg: ChatMessage = { id: randomUUID(), from, text, translated, audio, at: new Date().toISOString() };
      const after = appendMessage(id, msg); // re-read: the visit may have changed during the translation
      if (!after) return Response.json({ error: "not found" }, { status: 404 });
      return Response.json(publicVisit(after));
    }
    case "confirm": {
      const p = (a.prescription && typeof a.prescription === "object" ? a.prescription : null) as Record<string, unknown> | null;
      if (!p || !Array.isArray(p.medicines)) return bad("bad prescription");
      const medicines = p.medicines.slice(0, 20).map(cleanMedicine).filter((m): m is Medicine => m !== null);
      const reviewDays = Math.trunc(Number(p.reviewDays));
      const pres: Prescription = {
        diagnosis: str(p.diagnosis, 500),
        medicines,
        advice: str(p.advice, 2000),
        reviewDays: Number.isFinite(reviewDays) && reviewDays > 0 ? Math.min(365, reviewDays) : null,
        reviewDate: null,
        confirmedAt: new Date().toISOString(),
      };
      if (!pres.diagnosis && !pres.medicines.length) return bad("bad prescription");
      pres.reviewDate = pres.reviewDays ? addDays(pres.reviewDays) : null;
      if (llmEnabled() && v.lang !== "en") {
        try {
          const loc = await llmLocalize(pres, v.lang);
          pres.medicines = pres.medicines.map((m, i) => ({ ...m, nameLocal: loc.medicineNames[i] ?? null }));
          pres.adviceLocal = loc.advice;
        } catch { /* keep English names; the summary still reads */ }
      }
      pres.summaryLocal = buildSummary(pres, v.lang);
      patch = { prescription: pres, status: "prescribed" };
      break;
    }
    case "dispense":
      patch = { status: "dispensed" };
      break;
    default:
      return bad("unknown action");
  }
  const out = updateVisit(id, patch);
  return out ? Response.json(publicVisit(out)) : Response.json({ error: "not found" }, { status: 404 });
}
