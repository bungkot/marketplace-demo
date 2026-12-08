import { createClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/http";
import type { Database } from "@/lib/database.types";

export function createServiceRoleSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new ApiError(
      503,
      "SUPABASE_NOT_CONFIGURED",
      "The data service is not configured for seller onboarding.",
    );
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
