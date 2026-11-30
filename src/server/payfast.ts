import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { resolve4 } from "node:dns/promises";

/**
 * ===========================================================================
 *  PAYFAST
 * ===========================================================================
 *
 *  Card and instant-EFT payments through Payfast's hosted payment page
 *  ("custom integration"). Follows Payfast's own PHP SDK
 *  (github.com/Payfast/payfast-php-sdk: Auth::generateSignature and
 *  Notification::isValidNotification).
 *
 *    1. Checkout saves the order (Received, unpaid) and sends the shopper to
 *       Payfast with a signed form: paymentForm().
 *    2. Payfast tells the store the outcome by posting an ITN (instant
 *       transaction notification) to /api/payfast/notify.
 *    3. The order is marked paid ONLY after processItn() has verified that
 *       notification four ways — signature, source address, amount, and
 *       Payfast's own confirmation — and the database re-checks the amount.
 *       The shopper's return to the site never marks anything paid.
 *
 *  Credentials come from the server's environment only (never the repo, never
 *  the browser): PAYFAST_MERCHANT_ID, PAYFAST_MERCHANT_KEY, PAYFAST_PASSPHRASE
 *  and PAYFAST_SANDBOX=true for Payfast's sandbox. The merchant id and key go
 *  into the payment form by Payfast's design; the passphrase never does.
 */

export type PayfastConfig = {
  merchantId: string;
  merchantKey: string;
  passphrase: string;
  sandbox: boolean;
};

const read = (name: string) => process.env[name]?.trim() || undefined;

/** The Payfast settings, or null when any is missing (Payfast is then not offered). */
export function payfastConfig(): PayfastConfig | null {
  const merchantId = read("PAYFAST_MERCHANT_ID");
  const merchantKey = read("PAYFAST_MERCHANT_KEY");
  const passphrase = read("PAYFAST_PASSPHRASE");
  if (!merchantId || !merchantKey || !passphrase) return null;
  if (!/^\d{1,20}$/.test(merchantId) || !/^[A-Za-z0-9]{1,40}$/.test(merchantKey)) return null;
  return { merchantId, merchantKey, passphrase, sandbox: /^(1|true|yes|on)$/i.test(read("PAYFAST_SANDBOX") ?? "") };
}

export function payfastHost(config: Pick<PayfastConfig, "sandbox">): string {
  return config.sandbox ? "sandbox.payfast.co.za" : "www.payfast.co.za";
}

/* ---------------------------------------------------------------- encoding */

/**
 * PHP's urlencode(), which Payfast signs with: letters, digits and "-_." stay,
 * a space becomes "+", every other UTF-8 byte becomes %XX in upper case.
 */
export function phpUrlencode(value: string): string {
  let out = "";
  for (const byte of Buffer.from(value, "utf8")) {
    if (
      (byte >= 0x30 && byte <= 0x39) ||
      (byte >= 0x41 && byte <= 0x5a) ||
      (byte >= 0x61 && byte <= 0x7a) ||
      byte === 0x2d ||
      byte === 0x2e ||
      byte === 0x5f
    ) {
      out += String.fromCharCode(byte);
    } else if (byte === 0x20) {
      out += "+";
    } else {
      out += `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
    }
  }
  return out;
}

type Pairs = [string, string][];

const paramString = (pairs: Pairs) => pairs.map(([key, value]) => `${key}=${phpUrlencode(value)}`).join("&");

const md5 = (text: string) => createHash("md5").update(text, "utf8").digest("hex");

/** Payfast's signature: MD5 of the fields in order, then the passphrase. */
export function signature(pairs: Pairs, passphrase: string): string {
  return md5(`${paramString(pairs)}&passphrase=${phpUrlencode(passphrase.trim())}`);
}

function sameHex(a: string, b: string): boolean {
  const left = Buffer.from(a.toLowerCase(), "utf8");
  const right = Buffer.from(b.toLowerCase(), "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

/* ------------------------------------------------------------ payment form */

export type PayfastForm = { action: string; fields: Pairs };

export type PayableOrder = {
  id: string;
  number: number;
  total: number;
  customer: { email: string };
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The form that takes the shopper to Payfast. Fields follow Payfast's
 * documented order; empty ones are left out, as Payfast's own SDK does.
 * `accessToken` is the secret of the shopper's order link, so they come back
 * to their own order page.
 */
export function paymentForm(
  order: PayableOrder,
  options: { origin: string; accessToken: string; storeName: string; config: PayfastConfig },
): PayfastForm {
  const { origin, accessToken, config } = options;
  const orderPage = `${origin}/orders/${order.id}?key=${encodeURIComponent(accessToken)}`;
  // Plain ASCII: what shows on Payfast's page and the shopper's statement.
  const store = options.storeName.replace(/[^\x20-\x7E]/g, "").trim() || "Order";
  const candidates: Pairs = [
    ["merchant_id", config.merchantId],
    ["merchant_key", config.merchantKey],
    ["return_url", `${orderPage}&payment=return`],
    ["cancel_url", `${orderPage}&payment=cancelled`],
    ["notify_url", `${origin}/api/payfast/notify`],
    ["email_address", EMAIL.test(order.customer.email) ? order.customer.email : ""],
    ["m_payment_id", order.id],
    ["amount", order.total.toFixed(2)],
    ["item_name", `${store} order #${order.number}`.slice(0, 100)],
  ];
  const fields = candidates
    .map(([key, value]) => [key, value.trim()] as [string, string])
    .filter(([, value]) => value !== "");
  return {
    action: `https://${payfastHost(config)}/eng/process`,
    fields: [...fields, ["signature", signature(fields, config.passphrase)]],
  };
}

/* ---------------------------------------------------- source of the ITN */

/** The hosts Payfast sends notifications from (Payfast's SDK, pfValidIP). */
const PAYFAST_HOSTS = ["www.payfast.co.za", "sandbox.payfast.co.za", "w1w.payfast.co.za", "w2w.payfast.co.za"];

/**
 * Payfast's published notification addresses. Checked together with the
 * hosts above; confirm against developers.payfast.co.za before going live,
 * and add to this list if Payfast announces new ones.
 */
const PAYFAST_RANGES = ["197.97.145.144/28", "41.74.179.192/27", "102.216.36.0/28", "102.216.36.128/28", "144.126.193.139/32"];

function ipv4(address: string): number | null {
  const match = address.replace(/^::ffff:/i, "").match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return null;
  const parts = match.slice(1).map(Number);
  if (parts.some((part) => part > 255)) return null;
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

export function inRange(address: string, cidr: string): boolean {
  const [base, bits] = cidr.split("/");
  const ip = ipv4(address);
  const network = ipv4(base);
  if (ip === null || network === null) return false;
  const size = Number(bits ?? 32);
  const mask = size === 0 ? 0 : (0xffffffff << (32 - size)) >>> 0;
  return (ip & mask) === (network & mask);
}

let resolved: { at: number; ips: Set<string> } | null = null;

/** The addresses Payfast's hosts resolve to now (cached for ten minutes). */
export async function payfastHostAddresses(): Promise<Set<string>> {
  if (resolved && Date.now() - resolved.at < 10 * 60 * 1000) return resolved.ips;
  const lists = await Promise.all(PAYFAST_HOSTS.map((host) => resolve4(host).catch(() => [] as string[])));
  const ips = new Set(lists.flat());
  if (ips.size > 0) resolved = { at: Date.now(), ips };
  return ips;
}

export function isPayfastAddress(address: string, hostAddresses: Set<string>): boolean {
  const plain = address.replace(/^::ffff:/i, "");
  return hostAddresses.has(plain) || PAYFAST_RANGES.some((range) => inRange(plain, range));
}

/**
 * The address a request came from. On Netlify, `x-nf-client-connection-ip`
 * is set by Netlify's edge; elsewhere the first `x-forwarded-for` hop.
 */
export function sourceAddress(headers: Headers): string {
  return (
    headers.get("x-nf-client-connection-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    ""
  );
}

/* --------------------------------------------------------------------- ITN */

export type ItnDeps = {
  /** Payfast's host addresses (DNS). */
  hostAddresses(): Promise<Set<string>>;
  /** POSTs the parameter string to Payfast's validate endpoint; true only for "VALID". */
  confirmWithPayfast(host: string, body: string): Promise<boolean>;
  findOrder(id: string): Promise<{ id: string; total: number; paymentMethod: string } | null>;
  recordPayment(input: { orderId: string; amount: number; paymentStatus: string; pfPaymentId: string }): Promise<string>;
};

export type ItnOutcome = {
  /** The HTTP status to answer Payfast with: 2xx stops its retries, 5xx asks for one. */
  status: number;
  /** For the server log. Never includes the shopper's details. */
  result: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Verifies a Payfast notification and, only when every check passes, records
 * it on the order. The checks follow Payfast's SDK:
 *   1. signature — over the posted fields up to `signature`, with the passphrase;
 *   2. source — the sender's address belongs to Payfast;
 *   3. amount — `amount_gross` equals the order's total (to the cent);
 *   4. confirmation — Payfast's validate endpoint answers "VALID" for the
 *      exact same fields.
 * Only the signed fields are ever read.
 */
export async function processItn(body: string, source: string, config: PayfastConfig, deps: ItnDeps): Promise<ItnOutcome> {
  if (body.length === 0 || body.length > 20_000) return { status: 400, result: "rejected: empty or oversized body" };

  const posted = [...new URLSearchParams(body)];
  const at = posted.findIndex(([key]) => key === "signature");
  if (at < 1) return { status: 400, result: "rejected: no signature" };
  const signed = posted.slice(0, at) as Pairs;
  const keys = new Set(signed.map(([key]) => key));
  if (keys.size !== signed.length) return { status: 400, result: "rejected: repeated fields" };
  const field = (name: string) => signed.find(([key]) => key === name)?.[1] ?? "";

  // 1. Signature, with the passphrase only the store and Payfast know.
  if (!sameHex(posted[at][1], signature(signed, config.passphrase))) return { status: 400, result: "rejected: bad signature" };
  if (field("merchant_id") !== config.merchantId) return { status: 400, result: "rejected: another merchant" };

  // 2. Source address.
  if (!isPayfastAddress(source, await deps.hostAddresses())) {
    return { status: 403, result: `rejected: not from Payfast (${source || "no address"})` };
  }

  // 3. The order, and the amount against its total.
  const orderId = field("m_payment_id");
  if (!UUID.test(orderId)) return { status: 400, result: "rejected: no order id" };
  const order = await deps.findOrder(orderId);
  if (!order) return { status: 200, result: `ignored: order ${orderId} not found` };
  if (order.paymentMethod !== "payfast") return { status: 200, result: `ignored: order ${orderId} is not a Payfast order` };
  const amount = Number(field("amount_gross"));
  if (!Number.isFinite(amount) || Math.abs(amount - order.total) > 0.01) {
    return { status: 200, result: `ignored: amount ${field("amount_gross")} does not match order ${orderId}` };
  }

  // 4. Payfast's own confirmation of exactly these fields.
  let confirmed: boolean;
  try {
    confirmed = await deps.confirmWithPayfast(payfastHost(config), paramString(signed));
  } catch {
    return { status: 503, result: `retry: Payfast's confirmation was unreachable for order ${orderId}` };
  }
  if (!confirmed) return { status: 400, result: `rejected: Payfast did not confirm order ${orderId}` };

  const paymentStatus = field("payment_status").toUpperCase().replace(/[^A-Z_]/g, "").slice(0, 20);
  const recorded = await deps.recordPayment({ orderId, amount, paymentStatus, pfPaymentId: field("pf_payment_id") });
  return { status: 200, result: `${recorded}: order ${orderId}, Payfast status ${paymentStatus}` };
}

/** Payfast's validate endpoint, as its SDK calls it. */
export async function confirmWithPayfast(host: string, body: string): Promise<boolean> {
  const response = await fetch(`https://${host}/eng/query/validate`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Payfast validate answered ${response.status}`);
  return (await response.text()).trim() === "VALID";
}
