import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { initSslcommerzSession, siteOrigin } from "@/lib/sslcommerz";

export const runtime = "nodejs";

interface InitBody {
  invoiceId?: string;
  amount?: number;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerDistrict?: string;
}

export async function POST(request: Request) {
  let body: InitBody;
  try {
    body = (await request.json()) as InitBody;
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const invoiceId = String(body.invoiceId || "").trim();
  const amount = Number(body.amount);
  if (!invoiceId || !/^[\w-]{1,60}$/.test(invoiceId)) {
    return NextResponse.json({ message: "Invalid order." }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ message: "Invalid amount." }, { status: 400 });
  }

  const origin = siteOrigin(request);
  // Unique per attempt; SSLCommerz rejects reused transaction ids.
  const tranId = `HG${Date.now()}${randomBytes(3).toString("hex")}`;

  try {
    const gatewayUrl = await initSslcommerzSession({
      tranId,
      amount,
      successUrl: `${origin}/api/payment/sslcommerz/success`,
      failUrl: `${origin}/api/payment/sslcommerz/fail`,
      cancelUrl: `${origin}/api/payment/sslcommerz/cancel`,
      customerName: body.customerName || "",
      customerPhone: body.customerPhone || "",
      customerAddress: body.customerAddress || "",
      customerCity: body.customerDistrict || "",
      valueA: invoiceId,
      valueB: amount.toFixed(2),
      productName: `Order ${invoiceId}`,
    });
    return NextResponse.json({ gatewayUrl });
  } catch (error) {
    console.error("[sslcommerz] init failed:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { message: "Online payment শুরু করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন বা অন্য পেমেন্ট মেথড বাছাই করুন।" },
      { status: 502 },
    );
  }
}
