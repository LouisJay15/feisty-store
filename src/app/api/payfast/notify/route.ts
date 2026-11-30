import { getBackend } from "@/server/backend";
import {
  confirmWithPayfast,
  payfastConfig,
  payfastHostAddresses,
  processItn,
  sourceAddress,
} from "@/server/payfast";

/**
 * Payfast's ITN (instant transaction notification): Payfast posts here when a
 * payment completes, fails or is cancelled. This is the ONLY way an order is
 * marked paid by Payfast — the shopper's return to the site is never proof.
 * processItn() checks the signature, the sender, the amount and Payfast's own
 * confirmation before anything is recorded.
 */

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const config = payfastConfig();
  if (!config) return new Response("Payfast is not configured.", { status: 503 });

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 20_000) return new Response("Too large.", { status: 413 });
  const body = await request.text();

  const backend = getBackend();
  try {
    const outcome = await processItn(body, sourceAddress(request.headers), config, {
      hostAddresses: payfastHostAddresses,
      confirmWithPayfast,
      findOrder: (id) => backend.public.paymentTarget(id),
      recordPayment: (input) => backend.public.recordPayfastPayment(input),
    });
    // Ids, statuses and reasons only: never the shopper's details.
    const log = outcome.status >= 400 ? console.warn : console.info;
    log(`[payfast] ${outcome.result}`);
    return new Response(outcome.status < 300 ? "OK" : "Not accepted.", { status: outcome.status });
  } catch (error) {
    // Our side failed (the database, say): ask Payfast to try again later.
    console.error("[payfast] could not process a notification:", error instanceof Error ? error.message : error);
    return new Response("Try again.", { status: 500 });
  }
}
