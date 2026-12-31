import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import ScratchResult from "../ScratchResult";

export const dynamic = "force-dynamic";
export const metadata = { title: "পেমেন্ট সম্পন্ন হয়নি" };

export default async function PaymentFailedPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; reason?: string }>;
}) {
  const params = await searchParams;

  return (
    <>
      <SiteHeader />
      <ScratchResult kind="failed" cancelled={params.reason === "cancelled"} />
      <SiteFooter />
    </>
  );
}
