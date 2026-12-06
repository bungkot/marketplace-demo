import Link from "next/link";
import { ArrowLeft, MessageSquareText } from "lucide-react";
import { MessageInbox } from "@/components/marketplace/message-inbox";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function MessagesPage() {
  return (
    <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
      <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
        <Link
          href="/"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3")}
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          Marketplace
        </Link>
        <div className="mb-5 mt-5 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <MessageSquareText aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Select a message to read it.
            </p>
          </div>
        </div>
        <MessageInbox selectable />
      </div>
    </main>
  );
}
