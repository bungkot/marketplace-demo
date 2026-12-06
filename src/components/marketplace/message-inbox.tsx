"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  ApiRequestError,
  getApiErrorMessage,
  requestApi,
} from "@/lib/api/client";

type InboxMessage = {
  id: string;
  listingId: string | null;
  listingTitle: string;
  senderId: string | null;
  senderName: string;
  body: string | null;
  readAt: string | null;
  createdAt: string;
};

type InboxResponse = {
  data: InboxMessage[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
    unreadTotal: number;
  };
};

const MESSAGE_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
});

export function MessageInbox({ selectable = false }: { selectable?: boolean }) {
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    null,
  );
  const [total, setTotal] = useState(0);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isMarkingRead, setIsMarkingRead] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [requiresAuthentication, setRequiresAuthentication] = useState(false);
  const [requestNumber, setRequestNumber] = useState(0);
  const selectedMessage = selectable
    ? messages.find((message) => message.id === selectedMessageId)
    : undefined;

  useEffect(() => {
    const controller = new AbortController();

    async function loadMessages() {
      setIsLoading(true);
      setError(null);
      setRequiresAuthentication(false);

      try {
        const result = await requestApi<InboxResponse>(
          "/api/messages/inbox?limit=50&offset=0",
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setMessages(result.data);
          setTotal(result.pagination.total);
          setUnreadTotal(result.pagination.unreadTotal);
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setRequiresAuthentication(
            requestError instanceof ApiRequestError &&
              requestError.status === 401,
          );
          setError(getApiErrorMessage(requestError));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadMessages();
    return () => controller.abort();
  }, [requestNumber]);

  async function loadMoreMessages() {
    setIsLoadingMore(true);
    setError(null);

    try {
      const result = await requestApi<InboxResponse>(
        `/api/messages/inbox?limit=50&offset=${messages.length}`,
      );
      setMessages((current) => [...current, ...result.data]);
      setTotal(result.pagination.total);
      setUnreadTotal(result.pagination.unreadTotal);
    } catch (requestError) {
      setRequiresAuthentication(
        requestError instanceof ApiRequestError && requestError.status === 401,
      );
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function selectMessage(message: InboxMessage) {
    setSelectedMessageId(message.id);
    setReadError(null);
    if (message.readAt || isMarkingRead) {
      return;
    }

    setIsMarkingRead(true);
    try {
      const result = await requestApi<{
        data: { id: string; readAt: string };
      }>(`/api/messages/${encodeURIComponent(message.id)}`, {
        method: "PATCH",
      });
      setMessages((current) =>
        current.map((currentMessage) =>
          currentMessage.id === result.data.id
            ? { ...currentMessage, readAt: result.data.readAt }
            : currentMessage,
        ),
      );
      setUnreadTotal((current) => Math.max(0, current - 1));
      window.dispatchEvent(new Event("marketplace:messages-read"));
    } catch (requestError) {
      setReadError(getApiErrorMessage(requestError));
    } finally {
      setIsMarkingRead(false);
    }
  }

  return (
    <section aria-labelledby="buyer-messages-heading" className="min-w-0">
      <Card className="gap-0 px-4 py-4 shadow-sm">
        <CardHeader className="gap-3 px-0 pt-0">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
              <MessageSquareText aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="buyer-messages-heading"
                  className="truncate text-base font-semibold tracking-tight"
                >
                  Messages
                </h2>
                {unreadTotal > 0 ? (
                  <span
                    aria-label={`${unreadTotal} unread ${
                      unreadTotal === 1 ? "message" : "messages"
                    }`}
                    className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground"
                  >
                    {unreadTotal}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                Buyer questions about your listings
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="min-w-0 px-0 pb-0 pt-3">
          {isLoading ? (
            <p
              role="status"
              aria-live="polite"
              className="py-2 text-sm text-muted-foreground"
            >
              Loading messages…
            </p>
          ) : error && messages.length === 0 ? (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-destructive">
                {error}
                {requiresAuthentication ? (
                  <>
                    {" "}
                    <Link
                      href={
                        selectable
                          ? "/auth?next=%2Fmessages"
                          : "/auth?next=%2Fcreate"
                      }
                      className="font-medium underline underline-offset-4"
                    >
                      Sign in
                    </Link>
                    .
                  </>
                ) : null}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => setRequestNumber((current) => current + 1)}
              >
                Try again
              </Button>
            </div>
          ) : messages.length === 0 ? (
            <div className="rounded-xl bg-muted/60 px-3 py-4 text-center">
              <p className="text-sm font-medium">No messages yet</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Buyer messages will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-border/70">
                {messages.map((message) => (
                  <article key={message.id} className="min-w-0 py-3 first:pt-0">
                    {selectable ? (
                      <button
                        type="button"
                        aria-label={`Open message from ${message.senderName}`}
                        aria-pressed={selectedMessageId === message.id}
                        disabled={isMarkingRead}
                        onClick={() => void selectMessage(message)}
                        className={`block w-full rounded-lg px-2 py-1 text-left transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-ring ${
                          selectedMessageId === message.id ? "bg-muted" : ""
                        }`}
                      >
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold">
                            {message.senderName}
                          </span>
                          <time
                            dateTime={message.createdAt}
                            className="shrink-0 text-[11px] text-muted-foreground"
                          >
                            {MESSAGE_DATE_FORMATTER.format(
                              new Date(message.createdAt),
                            )}
                          </time>
                        </div>
                        <span className="mt-1 block line-clamp-2 break-words text-xs leading-5 text-muted-foreground">
                          {message.body || "This message has no content."}
                        </span>
                      </button>
                    ) : (
                      <>
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold">
                            {message.senderName}
                          </h3>
                          <time
                            dateTime={message.createdAt}
                            className="shrink-0 text-[11px] text-muted-foreground"
                          >
                            {MESSAGE_DATE_FORMATTER.format(
                              new Date(message.createdAt),
                            )}
                          </time>
                        </div>
                        <p className="mt-1 line-clamp-3 break-words text-xs leading-5 text-muted-foreground">
                          {message.body || "This message has no content."}
                        </p>
                      </>
                    )}
                    {message.listingId ? (
                      <Link
                        href={`/item/${message.listingId}`}
                        title={message.listingTitle}
                        className="mt-1 block truncate text-xs font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {message.listingTitle}
                      </Link>
                    ) : (
                      <p className="mt-1 truncate text-xs font-medium text-foreground">
                        {message.listingTitle}
                      </p>
                    )}
                    {!selectable && message.body && message.body.length > 180 ? (
                      <details className="mt-1">
                        <summary className="w-fit cursor-pointer text-xs font-medium text-primary underline-offset-4 hover:underline">
                          Read full message
                        </summary>
                        <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-foreground/90">
                          {message.body}
                        </p>
                      </details>
                    ) : null}
                  </article>
                ))}
              </div>

              {selectedMessage ? (
                <section
                  aria-label={`Message from ${selectedMessage.senderName}`}
                  className="mt-4 rounded-xl border border-border/70 bg-muted/40 p-4"
                >
                  <h3 className="text-sm font-semibold">
                    {selectedMessage.senderName}
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">
                    {selectedMessage.body || "This message has no content."}
                  </p>
                  <time
                    dateTime={selectedMessage.createdAt}
                    className="mt-3 block text-xs text-muted-foreground"
                  >
                    {MESSAGE_DATE_FORMATTER.format(
                      new Date(selectedMessage.createdAt),
                    )}
                  </time>
                  {readError ? (
                    <p role="alert" className="mt-2 text-sm text-destructive">
                      Couldn&apos;t mark this message as read: {readError}
                    </p>
                  ) : null}
                </section>
              ) : null}

              {error ? (
                <p role="alert" className="mt-3 text-xs text-destructive">
                  Couldn&apos;t load older messages: {error}
                </p>
              ) : null}

              {messages.length < total ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="mt-2 w-full"
                  disabled={isLoadingMore}
                  onClick={loadMoreMessages}
                >
                  {isLoadingMore ? "Loading…" : "Load older messages"}
                </Button>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
