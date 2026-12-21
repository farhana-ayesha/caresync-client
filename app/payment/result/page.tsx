import type { Metadata } from "next";
import { PaymentResult } from "@/components/payments/payment-result";

export const metadata: Metadata = {
  title: "Payment Result",
  description:
    "Check the status of your CareSync consultation payment and download your PDF receipt.",
};

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

export default async function PaymentResultPage({
  searchParams,
}: PageProps<"/payment/result">) {
  const query = await searchParams;
  const paymentId = firstValue(query.paymentId);
  const errorReason = firstValue(query.error);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      <PaymentResult paymentId={paymentId} errorReason={errorReason} />
    </div>
  );
}
