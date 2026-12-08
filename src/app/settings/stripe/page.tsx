import { Suspense } from "react";
import { StripeConnectForm } from "@/components/stripe/connect-form";

type StripeSettingsPageProps = {
  searchParams: Promise<{ stripe?: string | string[] }>;
};

export default function StripeSettingsPage({
  searchParams,
}: StripeSettingsPageProps) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="mb-8 max-w-2xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Seller settings
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Set up seller payouts
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Use the email address on your marketplace listing to connect your
          Stripe account. Stripe securely collects your payout and verification
          details.
        </p>
      </div>
      <Suspense
        fallback={
          <p role="status" className="text-sm text-muted-foreground">
            Loading seller setup…
          </p>
        }
      >
        <StripeSettingsForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function StripeSettingsForm({ searchParams }: StripeSettingsPageProps) {
  const { stripe } = await searchParams;
  const callbackState =
    stripe === "return" || stripe === "refresh" ? stripe : null;

  return <StripeConnectForm callbackState={callbackState} />;
}
