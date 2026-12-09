"use client";

import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type CheckoutSuccessErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function CheckoutSuccessError({
  reset,
}: CheckoutSuccessErrorProps) {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-5xl flex-1 items-start px-4 py-10 sm:px-6 sm:py-16"
    >
      <Card className="mx-auto w-full max-w-2xl">
        <CardHeader>
          <span
            aria-hidden="true"
            className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive"
          >
            <AlertCircle className="size-6" />
          </span>
          <CardTitle role="heading" aria-level={1}>
            We couldn’t verify this checkout
          </CardTitle>
          <CardDescription>
            <p role="alert">
              Payment status is temporarily unavailable. Please try again
              before starting another checkout.
            </p>
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-col items-stretch gap-3 border-t border-border/70 pt-6 sm:flex-row sm:items-center">
          <Button type="button" onClick={reset} size="lg">
            <RotateCcw aria-hidden="true" data-icon="inline-start" />
            Try again
          </Button>
          <Link
            href="/"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Continue browsing
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
