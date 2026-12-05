import { describe, expect, it, vi } from "vitest";
import { ApiRequestError, requestApi } from "./client";

describe("requestApi", () => {
  it("returns a successful API response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({ data: { id: "listing-id" } }),
      ),
    );

    await expect(requestApi<{ data: { id: string } }>("/api/listings")).resolves
      .toEqual({ data: { id: "listing-id" } });
  });

  it("preserves API error status and message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { error: { code: "UNAUTHENTICATED", message: "Sign in first." } },
          { status: 401 },
        ),
      ),
    );

    await expect(requestApi("/api/listings")).rejects.toMatchObject({
      name: "ApiRequestError",
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Sign in first.",
    } satisfies Partial<ApiRequestError>);
  });

  it("rejects malformed success payloads", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ listings: [] })),
    );

    await expect(requestApi("/api/listings")).rejects.toMatchObject({
      status: 200,
      code: "INVALID_RESPONSE",
    });
  });
});
