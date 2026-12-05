import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

export const metadata: Metadata = {
  title: "Sign in | Marketplace",
};

type AuthPageProps = {
  searchParams: Promise<{
    error?: string | string[];
    next?: string | string[];
  }>;
};

export default function AuthPage(props: AuthPageProps) {
  return (
    <Suspense fallback={<AuthPageFallback />}>
      <AuthPageContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function AuthPageContent({ searchParams }: AuthPageProps) {
  const { error, next } = await searchParams;

  return (
    <main id="main-content" className="flex-1 bg-muted/30 px-4 py-10" tabIndex={-1}>
      <div className="mx-auto max-w-lg">
        <p className="mb-2 text-sm font-semibold text-primary">
          Marketplace account
        </p>
        <h1 className="mb-6 text-3xl font-bold tracking-tight">
          Sign in or create an account
        </h1>
        <AuthForm
          callbackError={
            (Array.isArray(error) ? error[0] : error) === "callback"
          }
          redirectTo={getSafeRedirectPath(
            Array.isArray(next) ? next[0] : next,
          )}
        />
      </div>
    </main>
  );
}

function AuthPageFallback() {
  return (
    <main id="main-content" className="flex-1 bg-muted/30 px-4 py-10" tabIndex={-1}>
      <div className="mx-auto max-w-lg">
        <p role="status" className="text-sm text-muted-foreground">
          Loading account options…
        </p>
      </div>
    </main>
  );
}
