// Scratch card delivery-charge payments. Server only: talks to the backend's
// internal endpoints with the shared PROXY_SECRET.

import { NextResponse } from "next/server";
import { BASE } from "@/lib/api";

export const SCRATCH_REF_PATTERN = /^SC-[23456789A-HJKMNP-Z]{6}$/;

/** Redirects the browser to a scratch payment result page (303, after SSLCommerz's POST). */
export function scratchResultRedirect(origin: string, path: string, ref: string, reason?: string) {
  const url = new URL(path, origin);
  if (SCRATCH_REF_PATTERN.test(ref)) url.searchParams.set("ref", ref);
  if (reason) url.searchParams.set("reason", reason);
  return NextResponse.redirect(url, 303);
}

export interface ScratchPayment {
  referenceCode: string;
  paymentStatus: "pending" | "paid" | "failed";
  amount: number;
}

function internalHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const secret = process.env.PROXY_SECRET;
  return { ...(secret ? { "x-proxy-secret": secret } : {}), ...extra };
}

/** The saved claim's payment state and amount. Null when the claim does not exist. */
export async function fetchScratchPayment(referenceCode: string): Promise<ScratchPayment | null> {
  const res = await fetch(`${BASE}/scratch-cards/internal/payment/${encodeURIComponent(referenceCode)}`, {
    headers: internalHeaders(),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: ScratchPayment } | null;
  return json?.data ?? null;
}

export interface ScratchPaymentResult {
  status: "paid" | "failed";
  tranId?: string;
  valId?: string;
  amount?: number;
}

/** True when an SSLCommerz callback belongs to a scratch card (set in the init route). */
export function isScratchCallback(form: FormData | null): boolean {
  return form?.get("value_c") === "scratch";
}

/** Stores the validated payment result on the claim. Throws if the backend refuses it. */
export async function recordScratchPayment(referenceCode: string, result: ScratchPaymentResult): Promise<void> {
  const res = await fetch(`${BASE}/scratch-cards/internal/payment/${encodeURIComponent(referenceCode)}`, {
    method: "POST",
    headers: internalHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(result),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Scratch payment could not be recorded (${res.status})`);
}
