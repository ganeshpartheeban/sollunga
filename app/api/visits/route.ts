import { NextRequest, connection } from "next/server";
import { createVisit, listVisits, publicVisit, version } from "@/lib/store";
import { findRedFlags } from "@/lib/redflags";
import { isLang } from "@/lib/types";
import { bad, cleanFields, limited, readJson, str } from "@/lib/api";

export async function GET() {
  await connection();
  return Response.json({ version: version(), visits: listVisits().map(publicVisit) }, { headers: { "cache-control": "no-store" } });
}

// Creates the token. Only called after the patient confirmed the read-back.
export async function POST(req: NextRequest) {
  const slow = limited(req, "visits", 20);
  if (slow) return slow;
  const r = await readJson<{ lang?: unknown; fields?: unknown; story?: unknown; storyEn?: unknown }>(req);
  if ("res" in r) return r.res;
  const b = r.body;
  const story = str(b.story, 8000);
  if (!b.fields || typeof b.fields !== "object" || !story || !isLang(b.lang)) return bad("bad request");
  const storyEn = str(b.storyEn, 8000) || null;
  // Both versions are scanned: a language with no native word list still flags through the English story.
  const flags = [...findRedFlags(story), ...(storyEn ? findRedFlags(storyEn) : [])].filter((f, i, all) => all.findIndex((g) => g.label === f.label) === i);
  const v = createVisit({ lang: b.lang, fields: cleanFields(b.fields), story, storyEn, redFlags: flags });
  return Response.json(v);
}
