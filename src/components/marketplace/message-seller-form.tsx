"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  ApiRequestError,
  getApiErrorMessage,
  requestApi,
} from "@/lib/api/client";

type MessageSellerFormProps = {
  listingId: string;
  sellerName: string;
};

export function MessageSellerForm({
  listingId,
  sellerName,
}: MessageSellerFormProps) {
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requiresAuthentication, setRequiresAuthentication] = useState(false);
  const [messageSent, setMessageSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSending(true);
    setError(null);
    setRequiresAuthentication(false);
    setMessageSent(false);

    try {
      await requestApi<{ data: { id: string } }>("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ listingId, body: message }),
      });
      setMessage("");
      setMessageSent(true);
    } catch (requestError) {
      setRequiresAuthentication(
        requestError instanceof ApiRequestError && requestError.status === 401,
      );
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2}>
          Message seller
        </CardTitle>
        <CardDescription>
          Ask {sellerName} a question about this listing. Sending requires an
          authenticated account.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="seller-message">Message</FieldLabel>
              <Textarea
                id="seller-message"
                placeholder="Hi, is this still available?"
                maxLength={2000}
                required
                className="min-h-28 resize-y"
                value={message}
                onChange={(event) => {
                  setMessage(event.currentTarget.value);
                  setError(null);
                  setMessageSent(false);
                }}
              />
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-5 flex-col items-stretch gap-3 border-t pt-5">
          <Button type="submit" disabled={isSending || messageSent}>
            {isSending ? "Sending…" : messageSent ? "Message sent" : "Send message"}
            <Send aria-hidden="true" data-icon="inline-end" />
          </Button>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              Couldn&apos;t send your message: {error}
              {requiresAuthentication ? (
                <>
                  {" "}
                  <Link
                    href={`/auth?next=${encodeURIComponent(`/item/${listingId}`)}`}
                    className="font-medium underline underline-offset-4"
                  >
                    Sign in to send a message
                  </Link>
                  .
                </>
              ) : null}
            </p>
          ) : null}
          {messageSent ? (
            <p role="status" className="text-sm text-muted-foreground">
              Your message was sent to {sellerName}.
            </p>
          ) : null}
        </CardFooter>
      </form>
    </Card>
  );
}
