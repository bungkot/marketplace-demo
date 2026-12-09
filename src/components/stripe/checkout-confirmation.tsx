import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CheckoutOrderConfirmation } from "@/lib/stripe/order-confirmation";

type CheckoutConfirmationProps = {
  confirmation: CheckoutOrderConfirmation;
  sessionId: string | null;
};

const stateCopy = {
  paid: {
    label: "Confirmed",
    title: "Payment confirmed",
    description:
      "Your payment was verified by Marketplace. This order is confirmed.",
    icon: CheckCircle2,
    iconClassName: "bg-primary/10 text-primary",
  },
  pending: {
    label: "Processing",
    title: "Payment is processing",
    description:
      "We’re waiting for Stripe to confirm this payment. Refresh this page in a moment; don’t start another checkout yet.",
    icon: Clock3,
    iconClassName: "bg-muted text-muted-foreground",
  },
  expired: {
    label: "Expired",
    title: "Checkout expired",
    description:
      "This checkout session expired before Marketplace confirmed an order. Check the listing before trying again.",
    icon: Clock3,
    iconClassName: "bg-muted text-muted-foreground",
  },
  failed: {
    label: "Not completed",
    title: "Payment wasn’t completed",
    description:
      "Marketplace could not confirm this order. If your bank shows a charge, wait for the status to update before retrying.",
    icon: XCircle,
    iconClassName: "bg-destructive/10 text-destructive",
  },
  refunded: {
    label: "Refunded",
    title: "This order was refunded",
    description:
      "The refund is recorded by Marketplace. Your bank may take additional time to show the funds.",
    icon: RotateCcw,
    iconClassName: "bg-muted text-muted-foreground",
  },
  unavailable: {
    label: "Unverified",
    title: "We couldn’t verify this checkout",
    description:
      "There’s no matching Marketplace order for this link. If you believe you were charged, check with your bank before trying again.",
    icon: AlertCircle,
    iconClassName: "bg-destructive/10 text-destructive",
  },
} satisfies Record<
  CheckoutOrderConfirmation["status"],
  {
    label: string;
    title: string;
    description: string;
    icon: typeof CheckCircle2;
    iconClassName: string;
  }
>;

export function CheckoutConfirmation({
  confirmation,
  sessionId,
}: CheckoutConfirmationProps) {
  const copy = stateCopy[confirmation.status];
  const Icon = copy.icon;
  const isFailure =
    confirmation.status === "failed" ||
    confirmation.status === "unavailable";
  const amount =
    confirmation.status === "paid"
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: confirmation.currency.toUpperCase(),
        }).format(confirmation.amountCents / 100)
      : null;

  return (
    <section aria-labelledby="checkout-status-heading" className="w-full">
      <Card className="mx-auto w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className={cn(
                "grid size-12 shrink-0 place-items-center rounded-2xl",
                copy.iconClassName,
              )}
            >
              <Icon className="size-6" />
            </span>
            <div className="min-w-0">
              <Badge variant={isFailure ? "destructive" : "secondary"}>
                {copy.label}
              </Badge>
              <CardTitle
                id="checkout-status-heading"
                role="heading"
                aria-level={2}
                className="mt-2"
              >
                {copy.title}
              </CardTitle>
            </div>
          </div>
          <CardDescription>
            <p role={isFailure ? "alert" : "status"}>{copy.description}</p>
          </CardDescription>
        </CardHeader>
        {confirmation.status === "paid" ? (
          <CardContent>
            <dl className="grid gap-4 rounded-xl bg-muted/60 p-4 sm:grid-cols-2">
              {confirmation.listingTitle ? (
                <div className="min-w-0">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Item
                  </dt>
                  <dd className="mt-1 break-words font-medium">
                    {confirmation.listingTitle}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Total paid
                </dt>
                <dd className="mt-1 font-semibold tabular-nums">{amount}</dd>
              </div>
            </dl>
          </CardContent>
        ) : null}
        <CardFooter className="flex flex-col items-stretch gap-3 border-t border-border/70 pt-6 sm:flex-row sm:items-center">
          <Link
            href="/"
            className={buttonVariants({ size: "lg" })}
          >
            <ArrowLeft aria-hidden="true" data-icon="inline-start" />
            Continue browsing
          </Link>
          {confirmation.status === "pending" && sessionId ? (
            <form action="/checkout/success" method="get">
              <input type="hidden" name="session_id" value={sessionId} />
              <Button type="submit" variant="outline" size="lg">
                <RotateCcw aria-hidden="true" data-icon="inline-start" />
                Refresh payment status
              </Button>
            </form>
          ) : null}
        </CardFooter>
      </Card>
    </section>
  );
}

export function CheckoutConfirmationFallback() {
  return (
    <section aria-label="Order confirmation" className="w-full">
      <Card className="mx-auto w-full max-w-2xl">
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            Checking payment status
          </CardTitle>
          <CardDescription role="status">
            Marketplace is checking the order record. This does not confirm
            payment by itself.
          </CardDescription>
        </CardHeader>
      </Card>
    </section>
  );
}
