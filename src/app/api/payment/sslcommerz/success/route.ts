import { NextResponse } from "next/server";
import { siteOrigin, validateSslcommerzTransaction } from "@/lib/sslcommerz";

export const runtime = "nodejs";

// SSLCommerz POSTs the payment result here as a form.
export async function POST(request: Request) {
  const origin = siteOrigin(request);
  const form = await request.formData().catch(() => null);
  const valId = String(form?.get("val_id") || "");
  const invoiceId = String(form?.get("value_a") || "");
  const expectedAmount = Number(form?.get("value_b"));

  let verified = false;
  if (valId && invoiceId) {
    const tx = await validateSslcommerzTransaction(valId).catch(() => null);
    // Only a server-validated, paid transaction for the same amount counts.
    verified =
      !!tx &&
      (tx.status === "VALID" || tx.status === "VALIDATED") &&
      Number(tx.amount) === expectedAmount;
  }

  const status = verified ? "success" : "failed";
  const url = new URL("/payment/result", origin);
  url.searchParams.set("status", status);
  url.searchParams.set("invoiceId", invoiceId);
  return NextResponse.redirect(url, 303);
}
