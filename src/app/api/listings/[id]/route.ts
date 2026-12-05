import { apiHandler, jsonResponse, throwSupabaseError, ApiError } from "@/lib/api/http";
import { LISTING_SELECT, toListingApiItems } from "@/lib/api/listing-response";
import { validateUuid } from "@/lib/api/validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type ListingRouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = apiHandler<[ListingRouteContext]>(
  async (_request, { params }, responseHeaders) => {
    const { id } = await params;
    const listingId = validateUuid(id);
    const supabase = await createServerSupabaseClient(responseHeaders);

    const { data, error } = await supabase
      .from("listings")
      .select(LISTING_SELECT)
      .eq("id", listingId)
      .maybeSingle();

    if (error) {
      throwSupabaseError(error, "listing lookup");
    }
    if (!data) {
      throw new ApiError(404, "NOT_FOUND", "Listing not found.");
    }

    const [listing] = await toListingApiItems(supabase, [data]);
    return jsonResponse({ data: listing }, 200, responseHeaders);
  },
);
