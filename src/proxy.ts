import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";
import { getSignInRedirectUrl } from "@/lib/auth/redirect";

function isPublicRoute(pathname: string) {
  return (
    pathname === "/" ||
    pathname === "/settings/stripe" ||
    pathname === "/checkout/success" ||
    pathname.startsWith("/item/") ||
    pathname === "/auth/callback" ||
    pathname.startsWith("/auth/callback/")
  );
}

function copyAuthResponse(
  source: NextResponse,
  destination: NextResponse,
  cacheHeaders: Record<string, string>,
) {
  for (const cookie of source.cookies.getAll()) {
    destination.cookies.set(cookie);
  }

  for (const [name, value] of Object.entries(cacheHeaders)) {
    destination.headers.set(name, value);
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (isPublicRoute(pathname)) {
    return NextResponse.next({ request });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }

  let response = NextResponse.next({ request });
  let authCacheHeaders: Record<string, string> = {};
  const supabase = createServerClient<Database>(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, cacheHeaders) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        response = NextResponse.next({ request });
        authCacheHeaders = cacheHeaders;
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(cacheHeaders)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (
    error &&
    error.name !== "AuthSessionMissingError" &&
    error.status !== 401 &&
    error.status !== 403
  ) {
    throw error;
  }

  if (pathname === "/auth") {
    if (!user) {
      return response;
    }

    const homeResponse = NextResponse.redirect(new URL("/", request.url));
    copyAuthResponse(response, homeResponse, authCacheHeaders);
    return homeResponse;
  }

  if (user) {
    return response;
  }

  const redirectResponse = NextResponse.redirect(
    getSignInRedirectUrl(request.nextUrl),
  );
  copyAuthResponse(response, redirectResponse, authCacheHeaders);
  return redirectResponse;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.).*)"],
};
