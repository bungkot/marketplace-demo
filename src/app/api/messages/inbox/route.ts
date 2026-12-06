import {
  ApiError,
  apiHandler,
  jsonResponse,
  throwSupabaseError,
} from "@/lib/api/http";
import { requireUserId } from "@/lib/api/auth";
import { parsePagination } from "@/lib/api/validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type Pagination = ReturnType<typeof parsePagination>;

const getInbox = apiHandler<[Pagination]>(
  async (_request, pagination, responseHeaders) => {
    const supabase = await createServerSupabaseClient(responseHeaders);
    const recipientId = await requireUserId(supabase);

    const [inboxResult, unreadResult] = await Promise.all([
      supabase
      .from("messages")
      .select("id, listing_id, sender_id, body, read_at, created_at", {
        count: "exact",
      })
      .eq("recipient_id", recipientId)
      .order("created_at", { ascending: false })
      .range(pagination.offset, pagination.offset + pagination.limit - 1),
      supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", recipientId)
        .is("read_at", null),
    ]);

    if (inboxResult.error) {
      throwSupabaseError(inboxResult.error, "inbox message lookup");
    }
    if (unreadResult.error) {
      throwSupabaseError(unreadResult.error, "unread message count");
    }

    const messages = inboxResult.data ?? [];
    const listingIds = [
      ...new Set(
        messages.flatMap(({ listing_id }) => (listing_id ? [listing_id] : [])),
      ),
    ];
    const senderIds = [
      ...new Set(
        messages.flatMap(({ sender_id }) => (sender_id ? [sender_id] : [])),
      ),
    ];

    const [listings, senders] = await Promise.all([
      listingIds.length > 0
        ? supabase
            .from("listings")
            .select("id, title")
            .in("id", listingIds)
        : Promise.resolve({ data: [], error: null }),
      senderIds.length > 0
        ? supabase
            .from("profiles")
            .select("id, display_name")
            .in("id", senderIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (listings.error) {
      throwSupabaseError(listings.error, "inbox listing lookup");
    }
    if (senders.error) {
      throwSupabaseError(senders.error, "inbox sender lookup");
    }

    const listingTitles = new Map(
      (listings.data ?? []).map(({ id, title }) => [id, title]),
    );
    const senderNames = new Map(
      (senders.data ?? []).map(({ id, display_name }) => [id, display_name]),
    );

    return jsonResponse(
      {
        data: messages.map((message) => ({
          id: message.id,
          listingId: message.listing_id,
          listingTitle: message.listing_id
            ? (listingTitles.get(message.listing_id) ?? "Listing unavailable")
            : "Listing unavailable",
          senderId: message.sender_id,
          senderName: message.sender_id
            ? (senderNames.get(message.sender_id) ?? "Buyer")
            : "Buyer",
          body: message.body,
          readAt: message.read_at,
          createdAt: message.created_at,
        })),
        pagination: {
          ...pagination,
          total: inboxResult.count ?? 0,
          unreadTotal: unreadResult.count ?? 0,
        },
      },
      200,
      responseHeaders,
    );
  },
);

export async function GET(request: Request) {
  let pagination: Pagination;
  try {
    pagination = parsePagination(new URL(request.url).searchParams);
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error;
    }

    return jsonResponse(
      { error: { code: error.code, message: error.message } },
      error.status,
    );
  }

  return getInbox(request, pagination);
}
