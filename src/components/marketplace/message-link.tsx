"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ApiRequestError, requestApi } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type InboxCountResponse = {
  data: unknown[];
  pagination: { unreadTotal: number };
};

export function MessageLink() {
  const [messageCount, setMessageCount] = useState<number | null>(null);
  const [countUnavailable, setCountUnavailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMessageCount() {
      try {
        const result = await requestApi<InboxCountResponse>(
          "/api/messages/inbox?limit=1&offset=0",
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setMessageCount(result.pagination.unreadTotal);
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        if (!(error instanceof ApiRequestError && error.status === 401)) {
          setCountUnavailable(true);
        }
      }
    }

    window.addEventListener("marketplace:messages-read", loadMessageCount);
    void loadMessageCount();
    return () => {
      controller.abort();
      window.removeEventListener("marketplace:messages-read", loadMessageCount);
    };
  }, []);

  const label =
    messageCount === null || messageCount === 0
      ? "Messages"
      : `Messages, ${messageCount} ${
          messageCount === 1 ? "message" : "messages"
        }`;

  return (
    <>
      <Link
        href="/messages"
        aria-label={label}
        title={label}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "relative text-muted-foreground",
        )}
      >
        <Mail aria-hidden="true" className="size-5" />
        {messageCount !== null && messageCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground"
          >
            {messageCount > 99 ? "99+" : messageCount}
          </span>
        ) : null}
      </Link>
      {countUnavailable ? (
        <span className="sr-only" role="status">
          Message count is temporarily unavailable.
        </span>
      ) : null}
    </>
  );
}
