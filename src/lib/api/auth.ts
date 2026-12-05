import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/http";
import type { Database } from "@/lib/database.types";

export async function requireUserId(
  supabase: SupabaseClient<Database>,
): Promise<string> {
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    if (
      error.name === "AuthSessionMissingError" ||
      error.status === 401 ||
      error.status === 403
    ) {
      throw new ApiError(401, "UNAUTHENTICATED", "Sign in to perform this action.");
    }

    console.error("Supabase authentication check failed", {
      name: error.name,
      status: error.status,
    });
    throw new ApiError(
      503,
      "AUTH_SERVICE_ERROR",
      "Authentication is temporarily unavailable.",
    );
  }

  if (!data.user) {
    throw new ApiError(401, "UNAUTHENTICATED", "Sign in to perform this action.");
  }

  return data.user.id;
}
