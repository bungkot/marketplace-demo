import { Suspense } from "react";
import Link from "next/link";
import { Bell, Mail, Search, Store } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthActions } from "@/components/auth/auth-actions";
import { cn } from "@/lib/utils";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 shadow-sm backdrop-blur">
      <div className="mx-auto grid w-full max-w-screen-2xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3 sm:flex sm:h-[76px] sm:gap-5 sm:px-6 sm:py-0">
        <Link
          href="/"
          aria-label="Marketplace home"
          className="col-start-1 row-start-1 inline-flex shrink-0 items-center gap-3"
        >
          <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <Store aria-hidden="true" className="size-5" />
          </span>
          <span className="hidden text-lg font-bold tracking-tight text-foreground sm:inline">
            Marketplace
          </span>
        </Link>

        <form
          method="get"
          role="search"
          className="relative col-span-3 row-start-2 min-w-0 sm:col-span-1 sm:row-start-auto sm:mx-auto sm:w-full sm:max-w-xl sm:flex-1"
        >
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search Marketplace"
            name="search"
            maxLength={100}
            placeholder="Search Marketplace"
            className="h-11 rounded-full border-0 bg-muted/80 pl-11 pr-4 text-sm shadow-none focus-visible:border-0 focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </form>
        <div className="col-start-3 row-start-1 flex items-center justify-end gap-2">
          <nav
            aria-label="Header actions"
            className="flex items-center gap-1 sm:gap-2"
          >
            <Link
              href="/create#buyer-messages-heading"
              aria-label="Messages"
              title="Messages"
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon" }),
                "text-muted-foreground",
              )}
            >
              <Mail aria-hidden="true" className="size-5" />
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Notifications"
              title="Notifications coming soon"
              disabled
              className="text-muted-foreground"
            >
              <Bell aria-hidden="true" className="size-5" />
            </Button>
            <Suspense fallback={null}>
              <AuthActions />
            </Suspense>
          </nav>
        </div>
      </div>
    </header>
  );
}
