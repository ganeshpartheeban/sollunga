import { NextRequest } from "next/server";
import { randomUUID } from "crypto";
import { getVisit, updateVisit } from "@/lib/store";
import { llmEnabled, llmLocalize, llmTranslate } from "@/lib/llm";
import { addDays, buildSummary } from "@/lib/summary";
import { matchGeneric } from "@/lib/medicines";
import type { ChatMessage, Prescription, Visit } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const v = getVisit(id);
  if (!v) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(v, { headers: { "cache-control": "no-store" } });
}

type Action =
  | { action: "call"; room: number }
  | { action: "enter" }
  | { action: "ack_redflag" }
  | { action: "message"; from: "doctor" | "patient"; text: string; audio?: string | null }
  | { action: "confirm"; prescription: Prescription }
  | { action: "dispense" };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const v = getVisit(id);
  if (!v) return Response.json({ error: "not found" }, { status: 404 });
  const a = (await req.json()) as Action;
  let patch: Partial<Visit> = {};

  switch (a.action) {
    case "call":
      patch = { status: "called", room: Number(a.room) || 1 };
      break;
    case "enter":
      patch = { status: "in_room" };
      break;
    case "ack_redflag":
      patch = { redFlagAck: true };
      break;
    case "message": {
      const text = (a.text ?? "").trim();
      if (!text) return Response.json({ error: "empty" }, { status: 400 });
      const from = a.from === "doctor" ? "doctor" : "patient";
      const [src, dst] = from === "doctor" ? (["en", v.lang] as const) : ([v.lang, "en"] as const);
      let translated: string | null = null;
      if (src === dst) translated = text;
      else if (llmEnabled()) { try { translated = await llmTranslate(text, src, dst); } catch { translated = null; } }
      const msg: ChatMessage = { id: randomUUID(), from, text, translated, audio: a.audio ?? null, at: new Date().toISOString() };
      patch = { messages: [...v.messages, msg], status: v.status === "called" ? "in_room" : v.status };
      break;
    }
    case "confirm": {
      const p = a.prescription;
      if (!p || !Array.isArray(p.medicines)) return Response.json({ error: "bad prescription" }, { status: 400 });
      const medicines = p.medicines
        .filter((m) => m.name?.trim())
        .map((m) => ({ ...m, name: m.name.trim(), timesOfDay: m.timesOfDay?.length ? m.timesOfDay : ["morning" as const], inCommonList: matchGeneric(m.name).inList }));
      const pres: Prescription = {
        diagnosis: p.diagnosis ?? "",
        medicines,
        advice: p.advice ?? "",
        reviewDays: p.reviewDays ?? null,
        reviewDate: p.reviewDays ? addDays(p.reviewDays) : null,
        confirmedAt: new Date().toISOString(),
      };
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
      return Response.json({ error: "unknown action" }, { status: 400 });
  }
  return Response.json(updateVisit(id, patch));
}
