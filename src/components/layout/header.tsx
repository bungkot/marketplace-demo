import Link from "next/link";
import { Plus, Search, Store } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { AuthActions } from "@/components/auth/auth-actions";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-screen-2xl items-center gap-3 px-3 sm:px-5">
        <Link
          href="/"
          aria-label="Marketplace home"
          className="inline-flex shrink-0 items-center gap-2.5"
        >
          <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
            <Store aria-hidden="true" className="size-5" />
          </span>
          <span className="hidden text-lg font-bold tracking-tight sm:inline">
            Marketplace
          </span>
        </Link>

        <form
          method="get"
          role="search"
          className="relative min-w-0 flex-1 md:max-w-md"
        >
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search Marketplace"
            name="search"
            maxLength={100}
            placeholder="Search Marketplace"
            className="h-10 rounded-full border-0 bg-muted pl-10 text-sm shadow-none focus-visible:border-0 focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </form>
        <AuthActions />
        <Link
          href="/create"
          className={cn(buttonVariants(), "h-10 gap-2 px-3 sm:px-4")}
        >
          <Plus aria-hidden="true" data-icon="inline-start" />
          <span className="hidden sm:inline">Create listing</span>
          <span className="sm:hidden">Create</span>
        </Link>
      </div>
    </header>
  );
}
