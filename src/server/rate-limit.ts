import "server-only";
import { sha256 } from "@/server/crypto";
import { backendKind, supabaseConfig } from "@/server/env";
import { serviceClient } from "@/server/backend/supabase/clients";

/**
 * Fixed-window rate limits for sign-in, checkout and the other public
 * endpoints.
 *
 * On Supabase the counts live in the database (public.hit_rate_limit), so
 * they hold across Netlify's many short-lived servers; the key is hashed, so
 * no address is ever stored. If the database can't be reached, and on the
 * local store, a counter in this server's memory is used instead.
 */

type Window = { count: number; resetAt: number };
const globalKey = Symbol.for("storefront.rateLimits");
const buckets: Map<string, Window> =
  ((globalThis as Record<symbol, unknown>)[globalKey] as Map<string, Window>) ?? new Map();
(globalThis as Record<symbol, unknown>)[globalKey] = buckets;

export type RateLimitResult = { ok: boolean };

/** This server's own count: the local store, and the fallback. */
export function rateLimitInMemory(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [name, window] of buckets) if (window.resetAt <= now) buckets.delete(name);
  }
  const window = buckets.get(key);
  if (!window || window.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  window.count += 1;
  return { ok: window.count <= limit };
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  // Count here as well: the memory check also stops a burst before it reaches the database.
  const local = rateLimitInMemory(key, limit, windowMs);
  if (!local.ok) return local;

  const config = backendKind() === "supabase" ? supabaseConfig() : null;
  if (!config?.secretKey) return local;
  try {
    const { data, error } = await serviceClient(config).rpc("hit_rate_limit", {
      p_key_hash: sha256(key),
      p_limit: limit,
      p_window_seconds: Math.max(1, Math.round(windowMs / 1000)),
    });
    if (error) throw error;
    return { ok: data !== false };
  } catch (error) {
    // A database without the rate-limit migration yet, or unreachable: keep the memory count.
    console.warn("[rate-limit] using this server's count only:", error instanceof Error ? error.message : error);
    return local;
  }
}
