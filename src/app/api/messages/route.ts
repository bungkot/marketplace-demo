import {
  ApiError,
  apiHandlerWithoutRouteContext,
  assertSameOrigin,
  jsonResponse,
  readJsonBody,
  throwSupabaseError,
} from "@/lib/api/http";
import { requireUserId } from "@/lib/api/auth";
import {
  parseMessageInput,
  parsePagination,
  validateUuid,
} from "@/lib/api/validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const GET = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  const query = new URL(request.url).searchParams;
  const listingIds = query.getAll("listingId");
  if (listingIds.length !== 1) {
    throw new ApiError(400, "INVALID_QUERY", "listingId must be specified once.");
  }

  const listingId = validateUuid(listingIds[0], "listingId");
  const pagination = parsePagination(query);
  const supabase = await createServerSupabaseClient(responseHeaders);
  await requireUserId(supabase);

  const { data, error, count } = await supabase
    .from("messages")
    .select("id, listing_id, sender_id, recipient_id, body, created_at", {
      count: "exact",
    })
    .eq("listing_id", listingId)
    .order("created_at", { ascending: true })
    .range(pagination.offset, pagination.offset + pagination.limit - 1);

  if (error) {
    throwSupabaseError(error, "message lookup");
  }

  return jsonResponse(
    {
      data: (data ?? []).map((message) => ({
        id: message.id,
        listingId: message.listing_id,
        senderId: message.sender_id,
        recipientId: message.recipient_id,
        body: message.body,
        createdAt: message.created_at,
      })),
      pagination: { ...pagination, total: count ?? 0 },
    },
    200,
    responseHeaders,
  );
});

export const POST = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  assertSameOrigin(request);
  const input = parseMessageInput(await readJsonBody(request));
  const supabase = await createServerSupabaseClient(responseHeaders);
  const senderId = await requireUserId(supabase);

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, seller_id")
    .eq("id", input.listingId)
    .eq("status", "active")
    .maybeSingle();

  if (listingError) {
    throwSupabaseError(listingError, "message recipient lookup");
  }
  if (!listing || !listing.seller_id) {
    throw new ApiError(404, "NOT_FOUND", "Listing not found.");
  }
  if (listing.seller_id === senderId) {
    throw new ApiError(409, "SELF_MESSAGE", "You cannot message your own listing.");
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      listing_id: listing.id,
      sender_id: senderId,
      recipient_id: listing.seller_id,
      body: input.body,
    })
    .select("id, listing_id, sender_id, recipient_id, body, created_at")
    .single();

  if (error) {
    throwSupabaseError(error, "message creation");
  }

  return jsonResponse(
    {
      data: {
        id: data.id,
        listingId: data.listing_id,
        senderId: data.sender_id,
        recipientId: data.recipient_id,
        body: data.body,
        createdAt: data.created_at,
      },
    },
    201,
    responseHeaders,
  );
});
