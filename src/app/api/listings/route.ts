import {
  apiHandlerWithoutRouteContext,
  assertSameOrigin,
  jsonResponse,
  readJsonBody,
  throwSupabaseError,
} from "@/lib/api/http";
import { requireUserId } from "@/lib/api/auth";
import { LISTING_SELECT, toListingApiItems } from "@/lib/api/listing-response";
import {
  parseListingFilters,
  parseListingInput,
} from "@/lib/api/validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function escapeLikeValue(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export const GET = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  const filters = parseListingFilters(new URL(request.url).searchParams);
  const supabase = await createServerSupabaseClient(responseHeaders);

  let query = supabase
    .from("listings")
    .select(LISTING_SELECT, { count: "exact" })
    .eq("status", "active");

  if (filters.search) {
    query = query.ilike("title", `%${escapeLikeValue(filters.search)}%`);
  }
  if (filters.categoryId) {
    query = query.eq("category_id", filters.categoryId);
  }
  if (filters.location) {
    query = query.ilike("location", `%${escapeLikeValue(filters.location)}%`);
  }
  if (filters.minPrice !== undefined) {
    query = query.gte("price", filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    query = query.lte("price", filters.maxPrice);
  }

  if (filters.sort === "price-asc") {
    query = query
      .order("price", { ascending: true })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true });
  } else if (filters.sort === "price-desc") {
    query = query
      .order("price", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true });
  } else {
    query = query
      .order("created_at", { ascending: false })
      .order("id", { ascending: true });
  }

  const { data, error, count } = await query.range(
    filters.offset,
    filters.offset + filters.limit - 1,
  );
  if (error) {
    throwSupabaseError(error, "listing search");
  }

  return jsonResponse(
    {
      data: await toListingApiItems(supabase, data ?? []),
      pagination: {
        limit: filters.limit,
        offset: filters.offset,
        total: count ?? 0,
      },
    },
    200,
    responseHeaders,
  );
});

export const POST = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  assertSameOrigin(request);
  const input = parseListingInput(await readJsonBody(request));
  const supabase = await createServerSupabaseClient(responseHeaders);
  const sellerId = await requireUserId(supabase);

  const { data, error } = await supabase
    .from("listings")
    .insert({
      seller_id: sellerId,
      category_id: input.categoryId,
      title: input.title,
      description: input.description,
      price: input.price,
      location: input.location,
      status: input.status,
    })
    .select(LISTING_SELECT)
    .single();

  if (error) {
    throwSupabaseError(error, "listing creation");
  }

  const [listing] = await toListingApiItems(supabase, [data]);
  return jsonResponse({ data: listing }, 201, responseHeaders);
});
