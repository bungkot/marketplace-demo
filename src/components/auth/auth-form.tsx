"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/api/client";
import { getSupabaseClient } from "@/lib/supabase";

type AuthFormProps = {
  callbackError?: boolean;
  redirectTo: string;
};

type AuthMode = "sign-in" | "sign-up";

export function AuthForm({
  callbackError = false,
  redirectTo,
}: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    callbackError
      ? "This confirmation link is invalid or expired. Request a new one or sign in."
      : null,
  );
  const [message, setMessage] = useState<string | null>(null);

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError(null);
    setMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setIsSubmitting(true);

    try {
      const supabase = getSupabaseClient();

      if (mode === "sign-in") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.replace(redirectTo);
        router.refresh();
        return;
      }

      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", redirectTo);
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: displayName.trim() },
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.replace(redirectTo);
        router.refresh();
        return;
      }

      setMessage("Check your email for a link to confirm your account.");
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  const isSigningUp = mode === "sign-up";

  return (
    <Card className="mx-auto w-full max-w-lg">
      <CardHeader>
        <CardTitle>{isSigningUp ? "Create your account" : "Welcome back"}</CardTitle>
        <CardDescription>
          {isSigningUp
            ? "Create an account to publish listings and contact sellers."
            : "Sign in to publish listings and send messages."}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <FieldGroup className="gap-5">
            {isSigningUp ? (
              <Field>
                <FieldLabel htmlFor="auth-display-name">Display name</FieldLabel>
                <Input
                  id="auth-display-name"
                  name="displayName"
                  autoComplete="name"
                  maxLength={80}
                  pattern=".*\S.*"
                  required
                  value={displayName}
                  onChange={(event) =>
                    setDisplayName(event.currentTarget.value)
                  }
                />
              </Field>
            ) : null}
            <Field>
              <FieldLabel htmlFor="auth-email">Email</FieldLabel>
              <Input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="auth-password">Password</FieldLabel>
              <Input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isSigningUp ? "new-password" : "current-password"}
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.currentTarget.value)}
              />
              {isSigningUp ? (
                <FieldDescription>
                  Use at least 6 characters.
                </FieldDescription>
              ) : null}
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-6 flex-col items-stretch gap-3 border-t pt-6">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Please wait…"
              : isSigningUp
                ? "Create account"
                : "Sign in"}
          </Button>
          {error ? <FieldError>{error}</FieldError> : null}
          {message ? (
            <p role="status" className="text-sm text-muted-foreground">
              {message}
            </p>
          ) : null}
        </CardFooter>
      </form>
      <div className="px-8 pb-8 text-center text-sm text-muted-foreground">
        {isSigningUp ? "Already have an account?" : "New to Marketplace?"}{" "}
        <Button
          type="button"
          variant="link"
          className="h-auto p-0 normal-case tracking-normal"
          onClick={() => changeMode(isSigningUp ? "sign-in" : "sign-up")}
        >
          {isSigningUp ? "Sign in" : "Create an account"}
        </Button>
      </div>
      <div className="px-8 pb-6 text-center">
        <Link
          href="/"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Back to Marketplace
        </Link>
      </div>
    </Card>
  );
}
