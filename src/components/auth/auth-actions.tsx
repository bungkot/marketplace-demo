"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/client";
import { getSupabaseClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export function AuthActions() {
  const pathname = usePathname();
  const router = useRouter();
  const isHomeRoute = pathname === "/";
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (pathname === "/auth") {
      return;
    }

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
            setIsAuthenticated(Boolean(session?.user));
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
        setIsAuthenticated(Boolean(data.session?.user));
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
  }, [pathname]);

  async function signOut() {
    setIsSigningOut(true);
    setError(null);

    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) {
        setError(signOutError.message);
      } else {
        router.replace("/auth");
        router.refresh();
      }
    } catch (signOutError) {
      setError(getApiErrorMessage(signOutError));
    } finally {
      setIsSigningOut(false);
    }
  }

  if (pathname === "/auth") {
    return null;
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
      ) : isAuthenticated ? (
        isHomeRoute ? (
          <Link
            href="/create"
            className={cn(buttonVariants(), "h-10 gap-2 px-3 sm:px-4")}
          >
            <Plus aria-hidden="true" data-icon="inline-start" />
            Create Listing
          </Link>
        ) : (
          <Button
            type="button"
            variant="destructive"
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={isSigningOut}
            onClick={signOut}
          >
            {isSigningOut ? "Logging out…" : "Logout"}
          </Button>
        )
      ) : isHomeRoute ? (
        <Link
          href="/auth"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Sign In
        </Link>
      ) : (
        null
      )}
    </div>
  );
}
