import { NextResponse } from "next/server";
import { siteOrigin } from "@/lib/sslcommerz";
import { isScratchCallback, scratchResultRedirect } from "@/lib/scratchPayment";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = siteOrigin(request);
  const form = await request.formData().catch(() => null);

  // Unvalidated callback: it changes nothing. The claim stays pending, which already keeps
  // it out of the admin list and the count, and a new submit replaces it.
  if (isScratchCallback(form)) {
    const ref = String(form?.get("value_a") || "").trim().toUpperCase();
    return scratchResultRedirect(origin, "/payment/failed", ref);
  }

  const url = new URL("/payment/result", origin);
  url.searchParams.set("status", "failed");
  url.searchParams.set("invoiceId", String(form?.get("value_a") || ""));
  return NextResponse.redirect(url, 303);
}
