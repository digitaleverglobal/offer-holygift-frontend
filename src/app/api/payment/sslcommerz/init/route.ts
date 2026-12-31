import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { initSslcommerzSession, siteOrigin } from "@/lib/sslcommerz";
import { fetchScratchPayment, SCRATCH_REF_PATTERN } from "@/lib/scratchPayment";
import { fetchOrderPayment } from "@/lib/orderPayment";

export const runtime = "nodejs";

interface InitBody {
  kind?: string;
  invoiceId?: string;
  referenceCode?: string;
  amount?: number;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerDistrict?: string;
}

const PAYMENT_START_FAILED =
  "Online payment শুরু করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন বা অন্য পেমেন্ট মেথড বাছাই করুন।";

export async function POST(request: Request) {
  let body: InitBody;
  try {
    body = (await request.json()) as InitBody;
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  if (body.kind === "scratch") return initScratchPayment(request, body);

  const invoiceId = String(body.invoiceId || "").trim();
  if (!invoiceId || !/^[\w-]{1,60}$/.test(invoiceId)) {
    return NextResponse.json({ message: "Invalid order." }, { status: 400 });
  }

  // The amount is the order total the server priced at checkout. The browser's amount is ignored.
  const payment = await fetchOrderPayment(invoiceId).catch(() => null);
  if (!payment) {
    return NextResponse.json({ message: "অর্ডারের তথ্য পাওয়া যায়নি।" }, { status: 404 });
  }
  if (payment.paymentMethod !== "sslcommerz") {
    return NextResponse.json({ message: "এই অর্ডার অনলাইন পেমেন্টের নয়।" }, { status: 400 });
  }
  if (payment.paymentStatus === "paid") {
    return NextResponse.json({ message: "এই অর্ডারের পেমেন্ট আগেই সম্পন্ন হয়েছে।" }, { status: 409 });
  }
  const amount = payment.amount;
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
      ipnUrl: `${origin}/api/payment/sslcommerz/ipn`,
      customerName: body.customerName || "",
      customerPhone: body.customerPhone || "",
      customerAddress: body.customerAddress || "",
      customerCity: body.customerDistrict || "",
      valueA: payment.orderId,
      valueB: amount.toFixed(2),
      productName: `Order ${payment.orderId}`,
    });
    return NextResponse.json({ gatewayUrl });
  } catch (error) {
    console.error("[sslcommerz] init failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: PAYMENT_START_FAILED }, { status: 502 });
  }
}

// Scratch card delivery charge. The amount is read from the saved claim, never from the request.
async function initScratchPayment(request: Request, body: InitBody) {
  const referenceCode = String(body.referenceCode || "").trim().toUpperCase();
  if (!SCRATCH_REF_PATTERN.test(referenceCode)) {
    return NextResponse.json({ message: "Invalid claim." }, { status: 400 });
  }

  const payment = await fetchScratchPayment(referenceCode).catch(() => null);
  if (!payment) {
    return NextResponse.json({ message: "স্ক্র্যাচ কার্ডের তথ্য পাওয়া যায়নি। ফর্মটি আবার জমা দিন।" }, { status: 404 });
  }
  if (payment.paymentStatus !== "pending") {
    return NextResponse.json(
      { message: "এই কার্ডের ডেলিভারি চার্জ আগেই পরিশোধ হয়েছে বা পেমেন্ট বাতিল হয়েছে। ফর্মটি আবার জমা দিন।" },
      { status: 409 },
    );
  }

  const origin = siteOrigin(request);
  const tranId = `SC${Date.now()}${randomBytes(3).toString("hex")}`;

  try {
    const gatewayUrl = await initSslcommerzSession({
      tranId,
      amount: payment.amount,
      successUrl: `${origin}/api/payment/sslcommerz/success`,
      failUrl: `${origin}/api/payment/sslcommerz/fail`,
      cancelUrl: `${origin}/api/payment/sslcommerz/cancel`,
      ipnUrl: `${origin}/api/payment/sslcommerz/ipn`,
      customerName: String(body.customerName || ""),
      customerPhone: String(body.customerPhone || ""),
      customerAddress: String(body.customerAddress || ""),
      customerCity: String(body.customerDistrict || ""),
      valueA: referenceCode,
      valueB: payment.amount.toFixed(2),
      valueC: "scratch",
      productName: `Scratch card delivery ${referenceCode}`,
    });
    return NextResponse.json({ gatewayUrl });
  } catch (error) {
    console.error("[sslcommerz] scratch init failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: PAYMENT_START_FAILED }, { status: 502 });
  }
}
