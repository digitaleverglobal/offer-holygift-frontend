"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCart } from "@/context/CartContext";

interface Props {
  status: "success" | "failed" | "cancelled";
  invoiceId: string;
}

export default function PaymentResultClient({ status, invoiceId }: Props) {
  const router = useRouter();
  const { clearCart } = useCart();

  useEffect(() => {
    if (status !== "success") return;
    // Cart is kept until the payment is verified, so a failed or cancelled attempt can be retried.
    clearCart();
    router.replace(`/order-success?invoiceId=${encodeURIComponent(invoiceId)}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, invoiceId]);

  if (status === "success") {
    return (
      <main style={{ maxWidth: 560, margin: "60px auto", padding: "0 16px", textAlign: "center" }}>
        <p style={{ fontSize: 15, color: "#333" }}>পেমেন্ট সফল হয়েছে। অর্ডার কনফার্মেশন পেজে নিয়ে যাওয়া হচ্ছে...</p>
      </main>
    );
  }

  const cancelled = status === "cancelled";
  return (
    <main style={{ maxWidth: 560, margin: "60px auto", padding: "0 16px", textAlign: "center" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: "#111111", margin: "0 0 12px" }}>
        {cancelled ? "পেমেন্ট বাতিল করা হয়েছে" : "পেমেন্ট সম্পন্ন হয়নি"}
      </h1>
      <p style={{ fontSize: 14, color: "#6b7280", lineHeight: 1.6, margin: "0 0 24px" }}>
        আপনার কার্ট অক্ষত আছে। আবার চেষ্টা করুন অথবা ক্যাশ অন ডেলিভারি বেছে নিন।
      </p>
      <Link
        href="/checkout"
        style={{
          display: "inline-block",
          background: "#111111",
          color: "#fff",
          padding: "12px 28px",
          borderRadius: 8,
          fontWeight: 700,
          fontSize: 14,
          textDecoration: "none",
        }}
      >
        চেকআউটে ফিরে যান
      </Link>
    </main>
  );
}
