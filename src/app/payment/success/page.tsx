import { redirect } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { fetchScratchPayment, SCRATCH_REF_PATTERN } from "@/lib/scratchPayment";
import ScratchResult from "../ScratchResult";

export const dynamic = "force-dynamic";
export const metadata = { title: "পেমেন্ট সফল" };

// The callback marks the claim paid before redirecting here. This page reads the saved
// status again, so a made-up URL cannot show the success page for an unpaid claim.
export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const params = await searchParams;
  const ref = (params.ref || "").trim().toUpperCase();
  if (!SCRATCH_REF_PATTERN.test(ref)) redirect("/payment/failed");

  const payment = await fetchScratchPayment(ref);
  if (!payment || payment.paymentStatus === "failed") redirect(`/payment/failed?ref=${ref}`);

  return (
    <>
      <SiteHeader />
      {payment.paymentStatus === "paid" ? (
        <ScratchResult kind="success" referenceCode={ref} amount={payment.amount} />
      ) : (
        <ScratchResult kind="pending" referenceCode={ref} />
      )}
      <SiteFooter />
    </>
  );
}
