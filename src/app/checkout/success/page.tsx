import { Suspense } from "react";
import {
  CheckoutConfirmation,
  CheckoutConfirmationFallback,
} from "@/components/stripe/checkout-confirmation";
import {
  getCheckoutOrderConfirmation,
  parseCheckoutSessionId,
} from "@/lib/stripe/order-confirmation";

type CheckoutSuccessPageProps = {
  searchParams: Promise<{
    session_id?: string | string[];
  }>;
};

export default function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-16"
    >
      <div className="mb-8 max-w-2xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Marketplace order
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Order confirmation
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Your order status comes from Marketplace records verified by Stripe,
          not from the return link.
        </p>
      </div>
      <Suspense fallback={<CheckoutConfirmationFallback />}>
        <CheckoutStatus searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CheckoutStatus({
  searchParams,
}: CheckoutSuccessPageProps) {
  const { session_id: sessionIdParam } = await searchParams;
  const sessionId = parseCheckoutSessionId(sessionIdParam);

  if (!sessionId) {
    return (
      <CheckoutConfirmation
        confirmation={{ status: "unavailable" }}
        sessionId={null}
      />
    );
  }

  const confirmation = await getCheckoutOrderConfirmation(sessionId);
  return (
    <CheckoutConfirmation
      confirmation={confirmation}
      sessionId={sessionId}
    />
  );
}
