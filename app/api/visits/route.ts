import { NextRequest, connection } from "next/server";
import { createVisit, listVisits, version } from "@/lib/store";
import { findRedFlags } from "@/lib/redflags";
import { isLang, type Fields, type Lang } from "@/lib/types";

export async function GET() {
  await connection();
  return Response.json({ version: version(), visits: listVisits() }, { headers: { "cache-control": "no-store" } });
}

// Creates the token. Only called after the patient confirmed the read-back.
export async function POST(req: NextRequest) {
  const b = (await req.json()) as { lang: Lang; fields: Fields; story: string; storyEn: string | null };
  if (!b?.fields || !b.story || !isLang(b.lang)) return Response.json({ error: "bad request" }, { status: 400 });
  const v = createVisit({ lang: b.lang, fields: b.fields, story: b.story, storyEn: b.storyEn ?? null, redFlags: findRedFlags(b.story) });
  return Response.json(v);
}
