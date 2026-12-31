// SSLCommerz server-side helper. Server only: credentials never reach the browser bundle.
//
// Source of credentials, in order:
//   1. Admin panel > API Integration > Payment Gateway > SSLCommerz (stored in the backend),
//      read from the backend's internal endpoint with the shared PROXY_SECRET.
//   2. Fallback env vars (for deployments that have not saved the admin form yet):
//      SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWORD, SSLCOMMERZ_IS_LIVE ("true" = live)
//   SITE_URL  public site origin, e.g. https://holygift.net
//             (used for SSLCommerz success/fail/cancel callbacks)

import { BASE } from "@/lib/api";

const SANDBOX_HOST = "https://sandbox.sslcommerz.com";
const LIVE_HOST = "https://securepay.sslcommerz.com";

interface SslcommerzConfig {
  storeId: string;
  storePassword: string;
  host: string;
}

export async function sslcommerzConfig(): Promise<SslcommerzConfig> {
  type AdminConfig = { storeId: string; storePassword: string; isLive: boolean };
  let fromAdmin = null as AdminConfig | null;
  const secret = process.env.PROXY_SECRET;
  try {
    const res = await fetch(`${BASE}/site-settings/internal/sslcommerz`, {
      headers: secret ? { "x-proxy-secret": secret } : {},
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: AdminConfig | null };
      fromAdmin = json.data ?? null;
    }
  } catch {
    // Backend unreachable: fall back to env below.
  }

  if (fromAdmin) {
    return {
      storeId: fromAdmin.storeId,
      storePassword: fromAdmin.storePassword,
      host: fromAdmin.isLive ? LIVE_HOST : SANDBOX_HOST,
    };
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  if (!storeId || !storePassword) {
    throw new Error("SSLCommerz credentials are not configured.");
  }
  return {
    storeId,
    storePassword,
    host: process.env.SSLCOMMERZ_IS_LIVE === "true" ? LIVE_HOST : SANDBOX_HOST,
  };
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
  /** Optional marker for the callback ("scratch" = scratch card delivery charge). */
  valueC?: string;
  ipnUrl?: string;
  productName: string;
}

/** Creates a payment session and returns the SSLCommerz hosted payment page URL. */
export async function initSslcommerzSession(input: InitSessionInput): Promise<string> {
  const { storeId, storePassword, host } = await sslcommerzConfig();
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
  if (input.valueC) body.set("value_c", input.valueC);
  // Server-to-server notification; see app/api/payment/sslcommerz/ipn.
  if (input.ipnUrl) body.set("ipn_url", input.ipnUrl);

  const res = await fetch(`${host}/gwprocess/v4/api.php`, {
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
  value_c?: string;
}

/** Asks SSLCommerz to confirm a payment (never trust the callback body alone). */
export async function validateSslcommerzTransaction(valId: string): Promise<ValidatedTransaction | null> {
  const { storeId, storePassword, host } = await sslcommerzConfig();
  const url = new URL(`${host}/validator/api/validationserverAPI.php`);
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", storeId);
  url.searchParams.set("store_passwd", storePassword);
  url.searchParams.set("format", "json");

  const res = await fetch(url, { cache: "no-store" });
  const json = (await res.json().catch(() => null)) as ValidatedTransaction | null;
  return res.ok && json ? json : null;
}
