import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/http";

const {
  createServerSupabaseClientMock,
  requireUserIdMock,
  fromMock,
  messageQuery,
} = vi.hoisted(() => {
  const messageQuery = {
    update: vi.fn(),
    eq: vi.fn(),
    select: vi.fn(),
    maybeSingle: vi.fn(),
  };
  messageQuery.update.mockReturnValue(messageQuery);
  messageQuery.eq.mockReturnValue(messageQuery);
  messageQuery.select.mockReturnValue(messageQuery);

  return {
    createServerSupabaseClientMock: vi.fn(),
    requireUserIdMock: vi.fn(),
    fromMock: vi.fn(),
    messageQuery,
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: createServerSupabaseClientMock,
}));

vi.mock("@/lib/api/auth", () => ({
  requireUserId: requireUserIdMock,
}));

import { PATCH } from "./route";

const messageId = "550e8400-e29b-41d4-a716-446655440000";

function patchRequest(url: string) {
  return new Request(url, {
    method: "PATCH",
    headers: { origin: "http://marketplace.test" },
  });
}

describe("PATCH /api/messages/[id]", () => {
  beforeEach(() => {
    requireUserIdMock.mockResolvedValue("recipient-id");
    messageQuery.maybeSingle.mockResolvedValue({
      data: { id: messageId, read_at: "2026-12-06T12:30:00.000Z" },
      error: null,
    });
    fromMock.mockReturnValue(messageQuery);
    createServerSupabaseClientMock.mockResolvedValue({ from: fromMock });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("marks a message read only for its authenticated recipient", async () => {
    const response = await PATCH(
      patchRequest(`http://marketplace.test/api/messages/${messageId}`),
      { params: Promise.resolve({ id: messageId }) },
    );

    expect(response.status).toBe(200);
    expect(messageQuery.update).toHaveBeenCalledWith({
      read_at: expect.any(String),
    });
    expect(messageQuery.eq).toHaveBeenCalledWith("id", messageId);
    expect(messageQuery.eq).toHaveBeenCalledWith(
      "recipient_id",
      "recipient-id",
    );
    await expect(response.json()).resolves.toMatchObject({
      data: { id: messageId, readAt: expect.any(String) },
    });
  });

  it("does not update a message if the user is not authenticated", async () => {
    requireUserIdMock.mockRejectedValue(
      new ApiError(401, "UNAUTHENTICATED", "Sign in to perform this action."),
    );

    const response = await PATCH(
      patchRequest(`http://marketplace.test/api/messages/${messageId}`),
      { params: Promise.resolve({ id: messageId }) },
    );

    expect(response.status).toBe(401);
    expect(messageQuery.update).not.toHaveBeenCalled();
  });

  it("rejects cross-origin read updates", async () => {
    const response = await PATCH(
      new Request(`http://marketplace.test/api/messages/${messageId}`, {
        method: "PATCH",
        headers: { origin: "https://attacker.test" },
      }),
      { params: Promise.resolve({ id: messageId }) },
    );

    expect(response.status).toBe(403);
    expect(messageQuery.update).not.toHaveBeenCalled();
  });
});
