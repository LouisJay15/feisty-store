import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { inRange, isPayfastAddress, paymentForm, phpUrlencode, processItn, sourceAddress } = await import("./payfast");
type Deps = import("./payfast").ItnDeps;

/**
 * Reference values were computed with PHP's own urlencode() and md5(),
 * following Payfast's PHP SDK — the code Payfast signs and checks with.
 */

const config = { merchantId: "10000100", merchantKey: "46f0cd694581a", passphrase: "Feisty2026Pass", sandbox: true };
const ORDER = "0b0c0d0e-0000-4000-8000-000000000001";

const ITN_PARAMS =
  "m_payment_id=0b0c0d0e-0000-4000-8000-000000000001&pf_payment_id=1089250&payment_status=COMPLETE" +
  "&item_name=Feisty%E2%84%A2+order+%231001&item_description=&amount_gross=1999.00&amount_fee=-45.98" +
  "&amount_net=1953.02&custom_str1=&name_first=Zo%C3%AB&name_last=O%27Neil+%26+Co+%7E%2A" +
  "&email_address=zoe%40mail.example&merchant_id=10000100";
const ITN_SIGNATURE = "4aedbd8ec79547d0f859fc8968609f83";
const ITN = `${ITN_PARAMS}&signature=${ITN_SIGNATURE}`;
const PAYFAST_IP = "197.97.145.150";

function deps(overrides: Partial<Deps> = {}) {
  const recorded: unknown[] = [];
  const confirmed: string[] = [];
  const value: Deps = {
    hostAddresses: async () => new Set(["41.74.179.200"]),
    confirmWithPayfast: async (_host, body) => {
      confirmed.push(body);
      return true;
    },
    findOrder: async (id) => (id === ORDER ? { id, total: 1999, paymentMethod: "payfast" } : null),
    recordPayment: async (input) => {
      recorded.push(input);
      return "paid";
    },
    ...overrides,
  };
  return { value, recorded, confirmed };
}

describe("Payfast encoding and signatures", () => {
  it("encodes exactly like PHP's urlencode", () => {
    expect(phpUrlencode("a b~*'()!é™&=+/")).toBe("a+b%7E%2A%27%28%29%21%C3%A9%E2%84%A2%26%3D%2B%2F");
    expect(phpUrlencode("Safe-text_1.0")).toBe("Safe-text_1.0");
  });

  it("signs the payment form as Payfast expects, and never includes the passphrase", () => {
    const form = paymentForm(
      { id: ORDER, number: 1001, total: 1999, customer: { email: "o'neil+test@mail.example" } },
      { origin: "https://shop.example", accessToken: "abc_DEF-123", storeName: "Feisty™", config },
    );
    expect(form.action).toBe("https://sandbox.payfast.co.za/eng/process");
    expect(form.fields.map(([key]) => key)).toEqual([
      "merchant_id",
      "merchant_key",
      "return_url",
      "cancel_url",
      "notify_url",
      "email_address",
      "m_payment_id",
      "amount",
      "item_name",
      "signature",
    ]);
    expect(Object.fromEntries(form.fields)).toMatchObject({
      amount: "1999.00",
      item_name: "Feisty order #1001",
      return_url: `https://shop.example/orders/${ORDER}?key=abc_DEF-123&payment=return`,
      signature: "ec3559273c3c4dd2ca1108747367bbee",
    });
    expect(JSON.stringify(form)).not.toContain(config.passphrase);
  });

  it("uses Payfast's live site unless the sandbox is switched on", () => {
    const form = paymentForm(
      { id: ORDER, number: 1, total: 699, customer: { email: "" } },
      { origin: "https://shop.example", accessToken: "abc_DEF-123", storeName: "Feisty™", config: { ...config, sandbox: false } },
    );
    expect(form.action).toBe("https://www.payfast.co.za/eng/process");
    expect(form.fields.map(([key]) => key)).not.toContain("email_address");
  });
});

describe("Payfast notifications (ITN)", () => {
  it("records a payment only after all four checks pass", async () => {
    const d = deps();
    const outcome = await processItn(ITN, PAYFAST_IP, config, d.value);
    expect(outcome).toMatchObject({ status: 200, result: expect.stringMatching(/^paid/) });
    // Payfast is asked to confirm exactly the signed fields.
    expect(d.confirmed).toEqual([ITN_PARAMS]);
    expect(d.recorded).toEqual([{ orderId: ORDER, amount: 1999, paymentStatus: "COMPLETE", pfPaymentId: "1089250" }]);
  });

  it("rejects a tampered amount or a wrong passphrase: the signature no longer matches", async () => {
    for (const [body, passphrase] of [
      [ITN.replace("amount_gross=1999.00", "amount_gross=1.00"), config.passphrase],
      [ITN, "not-the-passphrase"],
    ]) {
      const d = deps();
      const outcome = await processItn(body, PAYFAST_IP, { ...config, passphrase }, d.value);
      expect(outcome).toMatchObject({ status: 400, result: "rejected: bad signature" });
      expect(d.recorded).toHaveLength(0);
    }
  });

  it("ignores fields added after the signature", async () => {
    const d = deps();
    await processItn(`${ITN}&amount_gross=1.00&payment_status=COMPLETE`, PAYFAST_IP, config, d.value);
    expect(d.recorded).toEqual([expect.objectContaining({ amount: 1999 })]);
  });

  it("rejects a notification that does not come from Payfast", async () => {
    const d = deps();
    expect(await processItn(ITN, "8.8.8.8", config, d.value)).toMatchObject({ status: 403 });
    expect(await processItn(ITN, "", config, d.value)).toMatchObject({ status: 403 });
    expect(d.recorded).toHaveLength(0);
    // Payfast's hosts' current addresses count too.
    expect(await processItn(ITN, "41.74.179.200", config, d.value)).toMatchObject({ status: 200 });
  });

  it("never pays an order whose total differs", async () => {
    const d = deps({ findOrder: async (id) => ({ id, total: 699, paymentMethod: "payfast" }) });
    const outcome = await processItn(ITN, PAYFAST_IP, config, d.value);
    expect(outcome.result).toMatch(/does not match/);
    expect(d.confirmed).toHaveLength(0);
    expect(d.recorded).toHaveLength(0);
  });

  it("never pays a non-Payfast order, another merchant's notification, or one Payfast does not confirm", async () => {
    const cod = deps({ findOrder: async (id) => ({ id, total: 1999, paymentMethod: "cod" }) });
    expect((await processItn(ITN, PAYFAST_IP, config, cod.value)).result).toMatch(/not a Payfast order/);

    const other = deps();
    expect(await processItn(ITN, PAYFAST_IP, { ...config, merchantId: "999" }, other.value)).toMatchObject({ status: 400 });

    const invalid = deps({ confirmWithPayfast: async () => false });
    expect(await processItn(ITN, PAYFAST_IP, config, invalid.value)).toMatchObject({ status: 400 });

    const down = deps({
      confirmWithPayfast: async () => {
        throw new Error("timeout");
      },
    });
    // Payfast retries a notification that gets a server error.
    expect(await processItn(ITN, PAYFAST_IP, config, down.value)).toMatchObject({ status: 503 });

    for (const run of [cod, other, invalid, down]) expect(run.recorded).toHaveLength(0);
  });

  it("refuses empty, unsigned and oversized bodies", async () => {
    const d = deps();
    expect((await processItn("", PAYFAST_IP, config, d.value)).status).toBe(400);
    expect((await processItn(ITN_PARAMS, PAYFAST_IP, config, d.value)).status).toBe(400);
    expect((await processItn("x=".padEnd(30_000, "a"), PAYFAST_IP, config, d.value)).status).toBe(400);
  });
});

describe("Payfast source addresses", () => {
  it("matches Payfast's ranges and resolved hosts, including IPv4-mapped IPv6", () => {
    expect(inRange("197.97.145.159", "197.97.145.144/28")).toBe(true);
    expect(inRange("197.97.145.160", "197.97.145.144/28")).toBe(false);
    expect(isPayfastAddress("::ffff:102.216.36.5", new Set())).toBe(true);
    expect(isPayfastAddress("10.0.0.1", new Set(["10.0.0.1"]))).toBe(true);
    expect(isPayfastAddress("not an ip", new Set())).toBe(false);
  });

  it("reads Netlify's client address header first", () => {
    const headers = new Headers({ "x-nf-client-connection-ip": "197.97.145.150", "x-forwarded-for": "1.1.1.1, 2.2.2.2" });
    expect(sourceAddress(headers)).toBe("197.97.145.150");
    expect(sourceAddress(new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" }))).toBe("1.1.1.1");
  });
});
