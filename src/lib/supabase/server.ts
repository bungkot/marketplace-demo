import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { ApiError } from "@/lib/api/http";
import type { Database } from "@/lib/database.types";

export async function createServerSupabaseClient(
  responseHeaders: Headers,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new ApiError(
      503,
      "SUPABASE_NOT_CONFIGURED",
      "The data service is not configured.",
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet, cacheHeaders) {
        for (const { name, value, options } of cookiesToSet) {
          cookieStore.set(name, value, options);
        }
        for (const [name, value] of Object.entries(cacheHeaders)) {
          responseHeaders.set(name, value);
        }
      },
    },
  });
}
