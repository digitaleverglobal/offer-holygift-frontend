import { NextResponse } from "next/server";
import { siteOrigin } from "@/lib/sslcommerz";
import { scratchResultRedirect } from "@/lib/scratchPayment";
import { settleSslcommerzCallback } from "@/lib/sslcommerzSettle";

export const runtime = "nodejs";

// SSLCommerz POSTs the payment result here as a form. The result is validated and saved
// by settleSslcommerzCallback (the same code the IPN uses); this route only redirects.
export async function POST(request: Request) {
  const origin = siteOrigin(request);
  const form = await request.formData().catch(() => null);
  const result = await settleSslcommerzCallback(form).catch((error) => {
    console.error("[sslcommerz] success callback failed:", error instanceof Error ? error.message : error);
    return { kind: "unknown" as const };
  });

  if (result.kind === "scratch") {
    return scratchResultRedirect(origin, result.paid ? "/payment/success" : "/payment/failed", result.reference);
  }

  const url = new URL("/payment/result", origin);
  url.searchParams.set("status", result.kind === "order" && result.paid ? "success" : "failed");
  url.searchParams.set("invoiceId", result.kind === "order" ? result.invoiceId : "");
  return NextResponse.redirect(url, 303);
}
