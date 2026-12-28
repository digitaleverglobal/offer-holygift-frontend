// SSLCommerz server-side helper. Server only: it reads the Store ID / Store Password
// from non-public env vars, so they never reach the browser bundle.
//
// Env (set in .env.local locally and in the host's environment in production):
//   SSLCOMMERZ_STORE_ID        store id from the SSLCommerz merchant panel
//   SSLCOMMERZ_STORE_PASSWORD  store password (keep secret)
//   SSLCOMMERZ_IS_LIVE         "true" for live, anything else = sandbox
//   SITE_URL                   public site origin, e.g. https://holygift.net
//                              (used for SSLCommerz success/fail/cancel callbacks)

const SANDBOX_HOST = "https://sandbox.sslcommerz.com";
const LIVE_HOST = "https://securepay.sslcommerz.com";

export function sslcommerzHost(): string {
  return process.env.SSLCOMMERZ_IS_LIVE === "true" ? LIVE_HOST : SANDBOX_HOST;
}

export function sslcommerzCredentials(): { storeId: string; storePassword: string } {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  if (!storeId || !storePassword) {
    throw new Error("SSLCommerz credentials are not configured on the server.");
  }
  return { storeId, storePassword };
}

/** Public origin used to build SSLCommerz callback URLs. */
export function siteOrigin(request: Request): string {
  const configured = process.env.SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

export interface InitSessionInput {
  tranId: string;
  amount: number;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  /** Round-tripped by SSLCommerz in the callback (max 255 chars each). */
  valueA: string;
  valueB: string;
  productName: string;
}

/** Creates a payment session and returns the SSLCommerz hosted payment page URL. */
export async function initSslcommerzSession(input: InitSessionInput): Promise<string> {
  const { storeId, storePassword } = sslcommerzCredentials();
  const body = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePassword,
    total_amount: input.amount.toFixed(2),
    currency: "BDT",
    tran_id: input.tranId,
    success_url: input.successUrl,
    fail_url: input.failUrl,
    cancel_url: input.cancelUrl,
    cus_name: input.customerName.slice(0, 50) || "Customer",
    // SSLCommerz requires an email field; the storefront does not collect one.
    cus_email: "customer@example.com",
    cus_add1: input.customerAddress.slice(0, 50) || "N/A",
    cus_city: input.customerCity.slice(0, 50) || "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: input.customerPhone,
    shipping_method: "NO",
    product_name: input.productName.slice(0, 100) || "Order",
    product_category: "General",
    product_profile: "general",
    num_of_item: "1",
    value_a: input.valueA,
    value_b: input.valueB,
  });

  const res = await fetch(`${sslcommerzHost()}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as
    | { status?: string; GatewayPageURL?: string; failedreason?: string }
    | null;
  if (!res.ok || json?.status !== "SUCCESS" || !json.GatewayPageURL) {
    throw new Error(json?.failedreason || "SSLCommerz session could not be created.");
  }
  return json.GatewayPageURL;
}

export interface ValidatedTransaction {
  status: string;
  tran_id: string;
  amount: string;
  currency: string;
  value_a?: string;
  value_b?: string;
}

/** Asks SSLCommerz to confirm a payment (never trust the callback body alone). */
export async function validateSslcommerzTransaction(valId: string): Promise<ValidatedTransaction | null> {
  const { storeId, storePassword } = sslcommerzCredentials();
  const url = new URL(`${sslcommerzHost()}/validator/api/validationserverAPI.php`);
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", storeId);
  url.searchParams.set("store_passwd", storePassword);
  url.searchParams.set("format", "json");

  const res = await fetch(url, { cache: "no-store" });
  const json = (await res.json().catch(() => null)) as ValidatedTransaction | null;
  return res.ok && json ? json : null;
}
