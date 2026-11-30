/**
 * Supabase keep-alive — a Netlify scheduled function.
 *
 * Supabase pauses a free project after about a week without activity, and a
 * paused project takes the shop offline until someone restores it in the
 * Supabase dashboard. Once a day this asks the store's database for one row
 * of its public settings — the same read any shopper's visit makes — so the
 * project never sits idle.
 *
 * It uses only the public (publishable) key: no secret is needed or read.
 * Runs on Netlify's free plan; see its runs under Logs → Functions.
 */

export default async function keepSupabaseAwake(): Promise<Response> {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = (process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY)?.trim();
  if (!url || !key) {
    console.warn("[keep-alive] SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set; nothing to ping.");
    return new Response("Not configured.", { status: 200 });
  }

  try {
    const response = await fetch(`${url}/rest/v1/store_settings?select=id&limit=1`, {
      // The publishable key goes in `apikey` only: it is not a JWT.
      headers: { apikey: key, accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    console.info(`[keep-alive] Supabase answered ${response.status}.`);
    return new Response(null, { status: response.ok ? 200 : 502 });
  } catch (error) {
    console.error("[keep-alive] Supabase could not be reached:", error instanceof Error ? error.message : error);
    return new Response(null, { status: 502 });
  }
}

// Every day at 03:17 UTC (05:17 in South Africa).
export const config = { schedule: "17 3 * * *" };
