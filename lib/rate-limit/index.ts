/**
 * Pluggable IP rate-limiter.
 *
 * - If UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set, uses Upstash
 *   REST (works in Node and Edge runtimes).
 * - Otherwise falls back to an in-memory token-bucket. Per-instance only —
 *   acceptable for single-replica dev / VPS, MUST be swapped before horizontal
 *   scaling.
 */

export type RateLimitResult = {
  ok: boolean;
  limit: number;
  remaining: number;
  resetAt: number; // epoch ms
};

export type Bucket = "embed-public" | "admin-auth" | "admin-api" | "default";

const LIMITS: Record<Bucket, number> = {
  "embed-public": 60,
  "admin-auth": 10,
  "admin-api": 120,
  default: 30,
};

const WINDOW_MS = 60_000;

// ─────────── In-memory implementation ───────────
const memory = new Map<string, { count: number; resetAt: number }>();

function memoryLimit(key: string, limit: number): RateLimitResult {
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt < now) {
    const fresh = { count: 1, resetAt: now + WINDOW_MS };
    memory.set(key, fresh);
    return { ok: true, limit, remaining: limit - 1, resetAt: fresh.resetAt };
  }
  entry.count += 1;
  return {
    ok: entry.count <= limit,
    limit,
    remaining: Math.max(0, limit - entry.count),
    resetAt: entry.resetAt,
  };
}

// Periodic compaction so the map cannot grow unbounded.
let lastSweep = 0;
function sweepIfStale() {
  const now = Date.now();
  if (now - lastSweep < WINDOW_MS) return;
  lastSweep = now;
  for (const [k, v] of memory) if (v.resetAt < now) memory.delete(k);
}

// ─────────── Upstash REST implementation ───────────
async function upstashLimit(
  url: string,
  token: string,
  key: string,
  limit: number,
): Promise<RateLimitResult> {
  // Atomic INCR + EXPIRE via pipeline.
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", key],
      ["PEXPIRE", key, String(WINDOW_MS), "NX"],
      ["PTTL", key],
    ]),
    // Don't let a slow Redis stall the request indefinitely.
    signal: AbortSignal.timeout(1500),
  });

  if (!res.ok) throw new Error(`Upstash error: ${res.status}`);
  const json = (await res.json()) as Array<{ result?: number; error?: string }>;
  const count = Number(json[0]?.result ?? 0);
  const ttl = Number(json[2]?.result ?? WINDOW_MS);

  return {
    ok: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    resetAt: Date.now() + Math.max(ttl, 0),
  };
}

// ─────────── Public API ───────────
export async function rateLimit(ip: string, bucket: Bucket): Promise<RateLimitResult> {
  const limit = LIMITS[bucket];
  const key = `rl:${bucket}:${ip}`;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    try {
      return await upstashLimit(url, token, key, limit);
    } catch {
      // Fail-open: do not let a Redis outage break the site. Fall back to memory.
    }
  }
  sweepIfStale();
  return memoryLimit(key, limit);
}

export { LIMITS, WINDOW_MS };
