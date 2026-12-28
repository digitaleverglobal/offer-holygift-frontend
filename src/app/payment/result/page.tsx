import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import PaymentResultClient from "./PaymentResultClient";

export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; invoiceId?: string }>;
}) {
  const params = await searchParams;
  const status = params.status === "success" ? "success" : params.status === "cancelled" ? "cancelled" : "failed";
  const invoiceId = (params.invoiceId || "").replace(/[^\w-]/g, "").slice(0, 60);

  return (
    <>
      <SiteHeader />
      <PaymentResultClient status={status} invoiceId={invoiceId} />
      <SiteFooter />
    </>
  );
}
