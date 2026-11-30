import { NextRequest } from "next/server";
import { getVisit } from "@/lib/store";

// A patient's recorded answer, served on its own so the queue polls stay small.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; mid: string }> }) {
  const { id, mid } = await params;
  const m = getVisit(id)?.messages.find((x) => x.id === mid);
  if (!m?.audio?.startsWith("data:")) return Response.json({ error: "not found" }, { status: 404 });
  const comma = m.audio.indexOf(",");
  const head = m.audio.slice(5, comma).split(";");
  if (!head.includes("base64")) return Response.json({ error: "not found" }, { status: 404 });
  const mime = head[0] && head[0].startsWith("audio/") ? head[0] : "audio/webm";
  return new Response(new Uint8Array(Buffer.from(m.audio.slice(comma + 1), "base64")), {
    headers: { "content-type": mime, "cache-control": "private, max-age=600" },
  });
}
