"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Plus, UserRound } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/client";
import { getSupabaseClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export function AuthActions() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);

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
  }, []);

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

  return (
    <div className="relative flex min-w-0 items-center gap-2">
      {error ? (
        <span
          role="alert"
          className="max-w-24 truncate text-[10px] text-destructive sm:max-w-48 sm:text-xs"
          title={error}
        >
          Account unavailable
        </span>
      ) : null}
      <details
        className="group relative"
        onToggle={(event) => setIsAccountMenuOpen(event.currentTarget.open)}
      >
        <summary
          role="button"
          aria-label="Account"
          aria-expanded={isAccountMenuOpen}
          aria-controls="account-menu"
          title="Account"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            "cursor-pointer list-none text-muted-foreground [&::-webkit-details-marker]:hidden",
          )}
        >
          <UserRound aria-hidden="true" className="size-5" />
        </summary>
        <div
          id="account-menu"
          role="group"
          aria-label="Account options"
          className="absolute right-0 top-full z-50 mt-2 min-w-52 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          <Link href="/settings/stripe" className={menuItemClass}>
            Seller payouts
          </Link>
          {isLoading ? (
            <p role="status" className="px-3 py-2 text-sm text-muted-foreground">
              Checking account…
            </p>
          ) : isAuthenticated ? (
            <>
              <Link href="/create" className={menuItemClass}>
                <Plus aria-hidden="true" className="size-4" />
                Create Listing
              </Link>
              <button
                type="button"
                disabled
                title="Profile is not available yet"
                className={cn(menuItemClass, "w-full justify-between")}
              >
                <span className="flex items-center gap-2">
                  <UserRound aria-hidden="true" className="size-4" />
                  Profile
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Coming soon
                </span>
              </button>
              <div aria-hidden="true" className="my-1 border-t border-border" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={cn(
                  menuItemClass,
                  "text-destructive hover:bg-destructive/10 hover:text-destructive",
                )}
                disabled={isSigningOut}
                onClick={signOut}
              >
                <LogOut aria-hidden="true" className="size-4" />
                {isSigningOut ? "Logging out…" : "Logout"}
              </Button>
            </>
          ) : (
            <Link href="/auth" className={menuItemClass}>
              Sign In
            </Link>
          )}
        </div>
      </details>
    </div>
  );
}

const menuItemClass =
  "flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted disabled:cursor-not-allowed disabled:opacity-50";
