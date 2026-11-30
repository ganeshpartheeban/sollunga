// A small per-client token bucket so one device on the LAN cannot burn the paid speech and
// model credit or scrape the free voice until it is blocked. In memory, per process; plenty for
// one hospital, and it resets with the container.
type Bucket = { tokens: number; at: number };
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5000;

/** True when the caller may proceed; refills at `perMinute`, holds at most `burst`. */
export function allow(key: string, perMinute: number, burst = perMinute): boolean {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b) {
    if (buckets.size >= MAX_KEYS) buckets.clear();
    b = { tokens: burst, at: now };
    buckets.set(key, b);
  }
  b.tokens = Math.min(burst, b.tokens + ((now - b.at) / 60000) * perMinute);
  b.at = now;
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  return true;
}
