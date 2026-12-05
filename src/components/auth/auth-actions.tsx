"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/client";
import { getSupabaseClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type AuthUser = {
  email: string | undefined;
};

export function AuthActions() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let receivedAuthEvent = false;
    let unsubscribe: (() => void) | undefined;

    void Promise.resolve()
      .then(() => getSupabaseClient())
      .then((supabase) => {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          receivedAuthEvent = true;
          if (isMounted) {
            setUser(session?.user ? { email: session.user.email } : null);
            setError(null);
            setIsLoading(false);
          }
        });

        unsubscribe = () => subscription.unsubscribe();
        return supabase.auth.getSession();
      })
      .then((result) => {
        if (!result || !isMounted || receivedAuthEvent) {
          return;
        }

        const { data, error: sessionError } = result;
        setUser(data.session?.user ? { email: data.session.user.email } : null);
        setError(sessionError?.message ?? null);
        setIsLoading(false);
      })
      .catch((sessionError: unknown) => {
        if (isMounted) {
          setError(getApiErrorMessage(sessionError));
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      unsubscribe?.();
    };
  }, []);

  async function signOut() {
    setIsSigningOut(true);
    setError(null);

    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) {
        setError(signOutError.message);
      }
    } catch (signOutError) {
      setError(getApiErrorMessage(signOutError));
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      {error ? (
        <span
          role="alert"
          className="max-w-24 truncate text-[10px] text-destructive sm:max-w-48 sm:text-xs"
          title={error}
        >
          Account unavailable
        </span>
      ) : null}
      {isLoading ? (
        <span role="status" className="sr-only">
          Checking account
        </span>
      ) : user ? (
        <>
          <span
            className="hidden max-w-36 truncate text-xs text-muted-foreground sm:inline"
            title={user.email ?? "Signed in"}
          >
            {user.email ?? "Signed in"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSigningOut}
            onClick={signOut}
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </Button>
        </>
      ) : (
        <Link
          href="/auth"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Sign in
        </Link>
      )}
    </div>
  );
}
