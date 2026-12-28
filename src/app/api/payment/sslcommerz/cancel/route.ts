import { NextResponse } from "next/server";
import { siteOrigin } from "@/lib/sslcommerz";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = siteOrigin(request);
  const form = await request.formData().catch(() => null);
  const url = new URL("/payment/result", origin);
  url.searchParams.set("status", "cancelled");
  url.searchParams.set("invoiceId", String(form?.get("value_a") || ""));
  return NextResponse.redirect(url, 303);
}
