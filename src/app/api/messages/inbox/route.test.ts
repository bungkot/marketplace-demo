import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/http";

const {
  createServerSupabaseClientMock,
  requireUserIdMock,
  fromMock,
  messageQuery,
  listingQuery,
  senderQuery,
} = vi.hoisted(() => {
  const messageQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    is: vi.fn(),
    order: vi.fn(),
    range: vi.fn(),
  };
  const listingQuery = { select: vi.fn(), in: vi.fn() };
  const senderQuery = { select: vi.fn(), in: vi.fn() };

  messageQuery.select.mockReturnValue(messageQuery);
  messageQuery.eq.mockReturnValue(messageQuery);
  messageQuery.is.mockReturnValue(messageQuery);
  messageQuery.order.mockReturnValue(messageQuery);
  listingQuery.select.mockReturnValue(listingQuery);
  senderQuery.select.mockReturnValue(senderQuery);

  return {
    createServerSupabaseClientMock: vi.fn(),
    requireUserIdMock: vi.fn(),
    fromMock: vi.fn(),
    messageQuery,
    listingQuery,
    senderQuery,
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: createServerSupabaseClientMock,
}));

vi.mock("@/lib/api/auth", () => ({
  requireUserId: requireUserIdMock,
}));

import { GET } from "./route";

describe("GET /api/messages/inbox", () => {
  beforeEach(() => {
    requireUserIdMock.mockResolvedValue("seller-id");
    messageQuery.range.mockResolvedValue({
      data: [
        {
          id: "message-id",
          listing_id: "listing-id",
          sender_id: "buyer-id",
          body: "Is this available?",
          read_at: null,
          created_at: "2026-12-05T10:00:00.000Z",
        },
      ],
      error: null,
      count: 1,
    });
    messageQuery.is.mockResolvedValue({
      data: null,
      error: null,
      count: 1,
    });
    listingQuery.in.mockResolvedValue({
      data: [{ id: "listing-id", title: "Vintage camera" }],
      error: null,
    });
    senderQuery.in.mockResolvedValue({
      data: [{ id: "buyer-id", display_name: "Camera buyer" }],
      error: null,
    });
    fromMock.mockImplementation((table: string) => {
      if (table === "messages") return messageQuery;
      if (table === "listings") return listingQuery;
      return senderQuery;
    });
    createServerSupabaseClientMock.mockResolvedValue({ from: fromMock });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("only returns messages addressed to the authenticated seller", async () => {
    const response = await GET(
      new Request(
        "http://marketplace.test/api/messages/inbox?recipientId=another-user",
      ),
    );

    expect(response.status).toBe(200);
    expect(messageQuery.eq).toHaveBeenCalledWith("recipient_id", "seller-id");
    await expect(response.json()).resolves.toMatchObject({
      data: [
        {
          id: "message-id",
          listingTitle: "Vintage camera",
          senderName: "Camera buyer",
          body: "Is this available?",
          readAt: null,
        },
      ],
      pagination: { limit: 50, offset: 0, total: 1, unreadTotal: 1 },
    });
  });

  it("does not query inbox messages when authentication fails", async () => {
    requireUserIdMock.mockRejectedValue(
      new ApiError(401, "UNAUTHENTICATED", "Sign in to perform this action."),
    );

    const response = await GET(
      new Request("http://marketplace.test/api/messages/inbox"),
    );

    expect(response.status).toBe(401);
    expect(fromMock).not.toHaveBeenCalled();
  });
});
