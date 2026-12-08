"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, BadgeCheck, CircleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage, requestApi } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type StripeConnectFormProps = {
  callbackState: "return" | "refresh" | null;
};

type SetupStatus = "idle" | "loading" | "complete" | "incomplete";

type StripeConnectResponse = {
  data: {
    status: "complete" | "incomplete";
    onboardingUrl?: string;
  };
};

const sellerEmailStorageKey = "marketplace.stripe.seller-email";

export function StripeConnectForm({
  callbackState,
}: StripeConnectFormProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<SetupStatus>("idle");
  const [onboardingUrl, setOnboardingUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!callbackState) {
      return;
    }

    let isActive = true;

    async function refreshSavedAccount() {
      const savedEmail = window.sessionStorage.getItem(sellerEmailStorageKey);
      if (!savedEmail) {
        return;
      }

      await Promise.resolve();
      if (!isActive) {
        return;
      }

      setEmail(savedEmail);
      setStatus("loading");
      setError(null);

      try {
        const { data } = await requestApi<StripeConnectResponse>(
          "/api/stripe/connect/refresh",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: savedEmail }),
          },
        );

        if (!isActive) {
          return;
        }

        setStatus(data.status);
        if (data.status === "complete") {
          window.sessionStorage.removeItem(sellerEmailStorageKey);
        }
      } catch (requestError) {
        if (isActive) {
          setStatus("idle");
          setError(getApiErrorMessage(requestError));
        }
      }
    }

    void refreshSavedAccount();

    return () => {
      isActive = false;
    };
  }, [callbackState]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setError(null);
    setOnboardingUrl(null);

    try {
      const { data } = await requestApi<StripeConnectResponse>(
        "/api/stripe/connect",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        },
      );

      const normalizedEmail = email.trim().toLowerCase();
      if (data.status === "complete") {
        window.sessionStorage.removeItem(sellerEmailStorageKey);
        setStatus("complete");
      } else {
        if (!data.onboardingUrl) {
          throw new Error("Stripe did not return a seller onboarding link.");
        }
        window.sessionStorage.setItem(sellerEmailStorageKey, normalizedEmail);
        setOnboardingUrl(data.onboardingUrl);
        setStatus("incomplete");
      }
    } catch (requestError) {
      setStatus("idle");
      setError(getApiErrorMessage(requestError));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connect your Stripe account</CardTitle>
        <CardDescription>
          Your email is checked against an existing listing before setup can
          begin. You do not need to sign in to the marketplace.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup className="gap-4">
            <Field data-invalid={Boolean(error)}>
              <FieldLabel htmlFor="seller-email">
                Email used on your listing
              </FieldLabel>
              <Input
                id="seller-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                value={email}
                aria-invalid={Boolean(error)}
                onChange={(event) => setEmail(event.currentTarget.value)}
              />
              <FieldDescription>
                Stripe onboarding opens on Stripe&apos;s secure website.
              </FieldDescription>
              {error ? <FieldError>{error}</FieldError> : null}
            </Field>
            <Button type="submit" disabled={status === "loading"}>
              {status === "loading" ? "Checking Stripe setup…" : "Connect with Stripe"}
            </Button>
          </FieldGroup>
        </form>

        {status === "complete" ? (
          <p role="status" className="mt-5 flex items-center gap-2 text-sm">
            <BadgeCheck aria-hidden="true" className="size-4 text-primary" />
            <Badge variant="default">Payout setup complete</Badge>
            Your account is ready for marketplace payments.
          </p>
        ) : null}
        {status === "incomplete" ? (
          <p role="status" className="mt-5 flex items-center gap-2 text-sm">
            <CircleAlert
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            <Badge variant="secondary">Setup incomplete</Badge>
            Finish the steps on Stripe, then return here to verify your status.
          </p>
        ) : null}
      </CardContent>
      {onboardingUrl ? (
        <CardFooter className="border-t border-border/70">
          <a
            href={onboardingUrl}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Continue to Stripe
            <ArrowUpRight aria-hidden="true" data-icon="inline-end" />
          </a>
        </CardFooter>
      ) : null}
    </Card>
  );
}
