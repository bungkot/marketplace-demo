"use client";

import { useState, type FormEvent } from "react";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { MarketplaceSeller } from "@/components/marketplace/items";

type MessageSellerFormProps = {
  seller: MarketplaceSeller;
};

export function MessageSellerForm({ seller }: MessageSellerFormProps) {
  const [messagePrepared, setMessagePrepared] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessagePrepared(true);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2}>
          Message seller
        </CardTitle>
        <CardDescription>
          Ask {seller.name} a question about this listing. Messages are not sent
          from this demo.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="buyer-name">Your name</FieldLabel>
              <Input
                id="buyer-name"
                name="name"
                autoComplete="name"
                maxLength={100}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="buyer-email">Your email</FieldLabel>
              <Input
                id="buyer-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="seller-message">Message</FieldLabel>
              <Textarea
                id="seller-message"
                name="message"
                placeholder="Hi, is this still available?"
                minLength={10}
                maxLength={1000}
                required
                className="min-h-28 resize-y"
              />
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-5 flex-col items-stretch gap-3 border-t pt-5">
          <Button type="submit">
            Send message
            <Send aria-hidden="true" data-icon="inline-end" />
          </Button>
          {messagePrepared ? (
            <p role="status" className="text-sm text-muted-foreground">
              Your message is ready, but was not sent. Messaging is not
              connected in this demo.
            </p>
          ) : null}
        </CardFooter>
      </form>
    </Card>
  );
}
