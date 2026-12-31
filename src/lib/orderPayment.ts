// Product order online payments. Server only: talks to the backend's internal
// endpoints with the shared PROXY_SECRET.

import { BASE } from "@/lib/api";

export interface OrderPayment {
  orderId: string;
  amount: number;
  paymentMethod: string;
  paymentStatus: string;
}

function internalHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const secret = process.env.PROXY_SECRET;
  return { ...(secret ? { "x-proxy-secret": secret } : {}), ...extra };
}

/** The order's server-priced amount and payment state. Null when the order does not exist. */
export async function fetchOrderPayment(invoiceId: string): Promise<OrderPayment | null> {
  const res = await fetch(`${BASE}/orders/internal/payment/${encodeURIComponent(invoiceId)}`, {
    headers: internalHeaders(),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: OrderPayment } | null;
  return json?.data ?? null;
}

export interface OrderPaymentResult {
  status: "paid" | "failed";
  tranId?: string;
  valId?: string;
  amount?: number;
}

/** Stores the validated payment result on the order. Throws if the backend refuses it. */
export async function recordOrderPayment(invoiceId: string, result: OrderPaymentResult): Promise<void> {
  const res = await fetch(`${BASE}/orders/internal/payment/${encodeURIComponent(invoiceId)}`, {
    method: "POST",
    headers: internalHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(result),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Order payment could not be recorded (${res.status})`);
}
