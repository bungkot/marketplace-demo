import { NextResponse } from "next/server";
import { getSafeRedirectPath } from "@/lib/auth/redirect";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const responseHeaders = new Headers();

  if (!code) {
    return NextResponse.redirect(
      new URL("/auth?error=callback", request.url),
      { headers: responseHeaders },
    );
  }

  const supabase = await createServerSupabaseClient(responseHeaders);
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("Supabase auth callback failed", {
      name: error.name,
      status: error.status,
    });
  }

  const destination = error
    ? "/auth?error=callback"
    : getSafeRedirectPath(requestUrl.searchParams.get("next") ?? undefined);

  return NextResponse.redirect(new URL(destination, request.url), {
    headers: responseHeaders,
  });
}
