import {
  ApiError,
  apiHandler,
  assertSameOrigin,
  jsonResponse,
  throwSupabaseError,
} from "@/lib/api/http";
import { requireUserId } from "@/lib/api/auth";
import { validateUuid } from "@/lib/api/validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type MessageRouteContext = {
  params: Promise<{ id: string }>;
};

export const PATCH = apiHandler<[MessageRouteContext]>(
  async (request, { params }, responseHeaders) => {
    assertSameOrigin(request);
    const { id } = await params;
    const messageId = validateUuid(id, "messageId");
    const supabase = await createServerSupabaseClient(responseHeaders);
    const recipientId = await requireUserId(supabase);

    const { data, error } = await supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("id", messageId)
      .eq("recipient_id", recipientId)
      .select("id, read_at")
      .maybeSingle();

    if (error) {
      throwSupabaseError(error, "mark message as read");
    }
    if (!data) {
      throw new ApiError(404, "NOT_FOUND", "Message not found.");
    }
    if (!data.read_at) {
      throw new ApiError(
        502,
        "READ_STATUS_ERROR",
        "The message read status could not be saved.",
      );
    }

    return jsonResponse(
      { data: { id: data.id, readAt: data.read_at } },
      200,
      responseHeaders,
    );
  },
);
