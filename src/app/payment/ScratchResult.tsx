import Link from "next/link";

const MAIN_STYLE = { maxWidth: 560, margin: "60px auto", padding: "0 16px", textAlign: "center" } as const;

const BUTTON_STYLE = {
  display: "inline-block",
  background: "#111111",
  color: "#fff",
  padding: "12px 28px",
  borderRadius: 8,
  fontWeight: 700,
  fontSize: 14,
  textDecoration: "none",
} as const;

interface SuccessProps {
  kind: "success";
  referenceCode: string;
  amount: number;
}

interface PendingProps {
  kind: "pending";
  referenceCode: string;
}

interface FailedProps {
  kind: "failed";
  cancelled?: boolean;
}

export default function ScratchResult(props: SuccessProps | PendingProps | FailedProps) {
  if (props.kind === "success") {
    return (
      <main style={MAIN_STYLE}>
        <div style={{ fontSize: 48, color: "#16a34a", lineHeight: 1 }} aria-hidden="true">✓</div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "#111111", margin: "16px 0 12px" }}>
          পেমেন্ট সফল হয়েছে
        </h1>
        <p style={{ fontSize: 14, color: "#374151", lineHeight: 1.7, margin: "0 0 16px" }}>
          আপনার স্ক্র্যাচ কার্ডের ডেলিভারি চার্জ ৳{props.amount.toLocaleString("bn-BD")} পরিশোধ হয়েছে।
          আমরা শীঘ্রই আপনার পুরস্কার পাঠানোর ব্যবস্থা করব।
        </p>
        <ReferenceBox code={props.referenceCode} />
        <Link href="/scratch-card/track" style={BUTTON_STYLE}>
          অর্ডার ট্র্যাক করুন
        </Link>
      </main>
    );
  }

  if (props.kind === "pending") {
    return (
      <main style={MAIN_STYLE}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "#111111", margin: "0 0 12px" }}>
          পেমেন্ট যাচাই করা হচ্ছে
        </h1>
        <p style={{ fontSize: 14, color: "#6b7280", lineHeight: 1.7, margin: "0 0 16px" }}>
          কিছুক্ষণ পর এই পেজটি আবার খুলুন। সমস্যা হলে আমাদের সাথে যোগাযোগ করুন।
        </p>
        <ReferenceBox code={props.referenceCode} />
        <Link href="/scratch-card/track" style={BUTTON_STYLE}>
          অর্ডার ট্র্যাক করুন
        </Link>
      </main>
    );
  }

  return (
    <main style={MAIN_STYLE}>
      <div style={{ fontSize: 48, color: "#dc2626", lineHeight: 1 }} aria-hidden="true">✕</div>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: "#111111", margin: "16px 0 12px" }}>
        {props.cancelled ? "পেমেন্ট বাতিল করা হয়েছে" : "পেমেন্ট সম্পন্ন হয়নি"}
      </h1>
      <p style={{ fontSize: 14, color: "#6b7280", lineHeight: 1.7, margin: "0 0 24px" }}>
        আপনার স্ক্র্যাচ কার্ডের তথ্য জমা হয়নি। আবার চেষ্টা করুন, ফর্মটি আবার পূরণ করে জমা দিন।
      </p>
      <Link href="/scratch-card" style={BUTTON_STYLE}>
        আবার চেষ্টা করুন
      </Link>
    </main>
  );
}

function ReferenceBox({ code }: { code: string }) {
  return (
    <div
      style={{
        margin: "0 0 24px",
        padding: "14px 16px",
        border: "1px dashed #d1d5db",
        borderRadius: 10,
        background: "#f9fafb",
      }}
    >
      <p style={{ fontSize: 12, color: "#6b7280", margin: "0 0 4px" }}>আপনার রেফারেন্স কোড</p>
      <p style={{ fontSize: 20, fontWeight: 800, color: "#111111", margin: 0, letterSpacing: 1 }}>{code}</p>
    </div>
  );
}
