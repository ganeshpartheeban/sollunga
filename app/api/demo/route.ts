import { NextRequest } from "next/server";
import { createVisit } from "@/lib/store";
import { DEMO_STORIES } from "@/lib/demo";
import { findRedFlags } from "@/lib/redflags";
import { limited } from "@/lib/api";

// Drops a sample patient into the queue so a staff screen has something to show.
export async function POST(req: NextRequest) {
  const slow = limited(req, "demo", 20);
  if (slow) return slow;
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  const d = DEMO_STORIES.find((s) => s.id === id) ?? DEMO_STORIES[0];
  const v = createVisit({ lang: d.lang, fields: { ...d.fields }, story: d.story, storyEn: d.storyEn, redFlags: findRedFlags(d.story) });
  return Response.json(v);
}

export async function GET() {
  return Response.json(DEMO_STORIES.map(({ id, lang, title, story }) => ({ id, lang, title, story })));
}
