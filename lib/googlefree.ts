// The public Google Translate voice, called directly (no axios, no extra dependency). This is
// the keyless voice: unofficial, robotic, can change or stop without notice. The text is split
// into pieces of at most 200 characters at spaces or punctuation, the way the translate page does.
const HOST = "https://translate.google.com";
const RPC = "/_/TranslateWebserverUi/data/batchexecute";
const MAX = 200;
const BREAK = /[\s﻿\xA0!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~।॥]/;

export function splitForTts(text: string, max = MAX): string[] {
  const out: string[] = [];
  let start = 0;
  while (text.length - start > max) {
    let end = start + max - 1;
    if (!BREAK.test(text[end]) && !BREAK.test(text[end + 1] ?? " ")) {
      let i = end;
      while (i > start && !BREAK.test(text[i])) i--;
      end = i > start ? i : end; // a single word longer than max is cut
    }
    out.push(text.slice(start, end + 1));
    start = end + 1;
  }
  out.push(text.slice(start));
  return out.map((s) => s.trim()).filter(Boolean);
}

async function piece(text: string, lang: string, slow: boolean): Promise<Buffer> {
  const req = JSON.stringify([[["jQ1olc", JSON.stringify([text, lang, slow ? true : null, "null"]), null, "generic"]]]);
  const r = await fetch(HOST + RPC, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: "f.req=" + encodeURIComponent(req),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw new Error(`google tts ${r.status}`);
  const body = await r.text();
  // The reply is a few JSON arrays separated by their byte lengths; find the one for this call.
  const line = body.split("\n").find((l) => l.startsWith("[[") && l.includes('"jQ1olc"'));
  if (!line) throw new Error("google tts: no audio in reply");
  const inner = (JSON.parse(line) as [unknown, unknown, string | null][])[0]?.[2];
  if (!inner) throw new Error(`google tts: no voice for ${lang}`);
  const b64 = (JSON.parse(inner) as [string])[0];
  if (!b64) throw new Error("google tts: empty audio");
  return Buffer.from(b64, "base64");
}

export async function googleFreeTts(text: string, lang: string, slow = false): Promise<Buffer> {
  const parts = splitForTts(text);
  const bufs = await Promise.all(parts.map((p) => piece(p, lang, slow)));
  return Buffer.concat(bufs);
}
