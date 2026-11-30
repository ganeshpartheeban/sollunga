import { randomUUID } from "crypto";
import type { Visit, Lang, Fields, RedFlag, ChatMessage } from "./types";

// One shared in-memory record for the whole hospital visit. Lives for the life of the
// process; a real deployment swaps this for Postgres without touching the screens.
// Two guards keep memory and privacy bounded: at most MAX_VISITS records, and a visit is
// dropped a day after it was created.
type Store = { visits: Map<string, Visit>; nextToken: number; version: number };

const MAX_VISITS = 2000;
const TTL_MS = 24 * 60 * 60 * 1000;

const g = globalThis as unknown as { __sollunga?: Store };
const store: Store = g.__sollunga ?? (g.__sollunga = { visits: new Map(), nextToken: 1, version: 0 });

const now = () => new Date().toISOString();

function purge() {
  const cutoff = Date.now() - TTL_MS;
  for (const [id, v] of store.visits) if (Date.parse(v.createdAt) < cutoff) store.visits.delete(id);
  while (store.visits.size >= MAX_VISITS) {
    const oldest = store.visits.keys().next().value;
    if (oldest === undefined) break;
    store.visits.delete(oldest);
  }
}

export function listVisits(): Visit[] {
  return [...store.visits.values()].sort((a, b) => a.token - b.token);
}
export function getVisit(id: string): Visit | undefined {
  return store.visits.get(id);
}
export function version() {
  return store.version;
}
export function createVisit(input: {
  lang: Lang; fields: Fields; story: string; storyEn: string | null; redFlags: RedFlag[];
}): Visit {
  purge();
  const v: Visit = {
    id: randomUUID(),
    token: store.nextToken++,
    lang: input.lang,
    fields: input.fields,
    story: input.story,
    storyEn: input.storyEn,
    redFlags: input.redFlags,
    redFlagAck: false,
    status: "waiting",
    room: null,
    messages: [],
    prescription: null,
    createdAt: now(),
    updatedAt: now(),
  };
  store.visits.set(v.id, v);
  store.version++;
  return v;
}
export function updateVisit(id: string, patch: Partial<Visit>): Visit | undefined {
  const v = store.visits.get(id);
  if (!v) return undefined;
  Object.assign(v, patch, { updatedAt: now() });
  store.version++;
  return v;
}
/** Appends in place, so two messages that arrive while a translation is in flight both survive. */
export function appendMessage(id: string, msg: ChatMessage): Visit | undefined {
  const v = store.visits.get(id);
  if (!v) return undefined;
  v.messages.push(msg);
  if (v.status === "called") v.status = "in_room";
  v.updatedAt = now();
  store.version++;
  return v;
}
/** The visit as the screens see it: recordings become links instead of megabytes in every poll. */
export function publicVisit(v: Visit): Visit {
  if (!v.messages.some((m) => m.audio?.startsWith("data:"))) return v;
  return { ...v, messages: v.messages.map((m) => (m.audio?.startsWith("data:") ? { ...m, audio: `/api/visits/${v.id}/audio/${m.id}` } : m)) };
}
export function resetStore() {
  store.visits.clear();
  store.nextToken = 1;
  store.version++;
}
