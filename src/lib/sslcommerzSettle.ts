// Shared handling of an SSLCommerz payment result. Used by the browser success callback
// and by the server-to-server IPN, so both reach the same outcome.
//
// Trust rules: the form fields are never trusted. The payment is re-checked with
// SSLCommerz's validation API, and it must be for this record (value_a), this amount
// (taken from our own saved record, not from the form), and not already used.

import { validateSslcommerzTransaction } from "@/lib/sslcommerz";
import {
  fetchScratchPayment,
  isScratchCallback,
  recordScratchPayment,
  SCRATCH_REF_PATTERN,
} from "@/lib/scratchPayment";
import { fetchOrderPayment, recordOrderPayment } from "@/lib/orderPayment";

export type SettleResult =
  | { kind: "scratch"; reference: string; paid: boolean }
  | { kind: "order"; invoiceId: string; paid: boolean }
  | { kind: "unknown" };

function isValidated(tx: { status: string } | null): boolean {
  return !!tx && (tx.status === "VALID" || tx.status === "VALIDATED");
}

export async function settleSslcommerzCallback(form: FormData | null): Promise<SettleResult> {
  if (!form) return { kind: "unknown" };
  const valId = String(form.get("val_id") || "");
  const valueA = String(form.get("value_a") || "").trim();
  const tranId = String(form.get("tran_id") || "");
  if (!valId || !valueA) return { kind: "unknown" };

  if (isScratchCallback(form)) {
    const reference = valueA.toUpperCase();
    if (!SCRATCH_REF_PATTERN.test(reference)) return { kind: "unknown" };
    const payment = await fetchScratchPayment(reference);
    if (!payment) return { kind: "scratch", reference, paid: false };
    if (payment.paymentStatus === "paid") return { kind: "scratch", reference, paid: true };

    const tx = await validateSslcommerzTransaction(valId).catch(() => null);
    const paid =
      isValidated(tx) &&
      tx!.value_a === reference &&
      tx!.value_c === "scratch" &&
      Number(tx!.amount) === payment.amount;
    // "failed" is written only for a transaction SSLCommerz knows and that belongs to this
    // claim. An unverified callback must not be able to change a claim's state.
    const genuineFailure = !paid && !!tx && tx.value_a === reference;
    if (!paid && !genuineFailure) return { kind: "scratch", reference, paid: false };
    try {
      await recordScratchPayment(reference, paid
        ? { status: "paid", tranId, valId, amount: payment.amount }
        : { status: "failed", tranId });
    } catch (error) {
      // Money may have been taken but the claim not updated: keep the ids for a manual check.
      console.error("[scratch-payment] result not recorded", { reference, tranId, valId }, error instanceof Error ? error.message : error);
      return { kind: "scratch", reference, paid: false };
    }
    return { kind: "scratch", reference, paid };
  }

  const payment = await fetchOrderPayment(valueA);
  if (!payment || payment.paymentMethod !== "sslcommerz") return { kind: "unknown" };
  if (payment.paymentStatus === "paid") return { kind: "order", invoiceId: payment.orderId, paid: true };

  const tx = await validateSslcommerzTransaction(valId).catch(() => null);
  const paid =
    isValidated(tx) &&
    tx!.value_a === valueA &&
    Number(tx!.amount) === payment.amount;
  const genuineFailure = !paid && !!tx && tx.value_a === valueA;
  if (!paid && !genuineFailure) return { kind: "order", invoiceId: payment.orderId, paid: false };
  try {
    await recordOrderPayment(valueA, paid
      ? { status: "paid", tranId, valId, amount: payment.amount }
      : { status: "failed", tranId });
  } catch (error) {
    console.error("[order-payment] result not recorded", { invoiceId: valueA, tranId, valId }, error instanceof Error ? error.message : error);
    return { kind: "order", invoiceId: payment.orderId, paid: false };
  }
  return { kind: "order", invoiceId: payment.orderId, paid };
}
