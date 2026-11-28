import { randomUUID } from "crypto";
import type { Visit, Lang, Fields, RedFlag } from "./types";

// One shared in-memory record for the whole hospital visit. Lives for the life of the
// process; a real deployment swaps this for Postgres without touching the screens.
type Store = { visits: Map<string, Visit>; nextToken: number; version: number };

const g = globalThis as unknown as { __sollunga?: Store };
const store: Store = g.__sollunga ?? (g.__sollunga = { visits: new Map(), nextToken: 1, version: 0 });

const now = () => new Date().toISOString();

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
export function resetStore() {
  store.visits.clear();
  store.nextToken = 1;
  store.version++;
}
