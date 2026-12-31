import { NextResponse } from "next/server";
import { siteOrigin } from "@/lib/sslcommerz";
import { isScratchCallback, scratchResultRedirect } from "@/lib/scratchPayment";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = siteOrigin(request);
  const form = await request.formData().catch(() => null);

  // Unvalidated callback: it changes nothing (see fail/route.ts).
  if (isScratchCallback(form)) {
    const ref = String(form?.get("value_a") || "").trim().toUpperCase();
    return scratchResultRedirect(origin, "/payment/failed", ref, "cancelled");
  }

  const url = new URL("/payment/result", origin);
  url.searchParams.set("status", "cancelled");
  url.searchParams.set("invoiceId", String(form?.get("value_a") || ""));
  return NextResponse.redirect(url, 303);
}
