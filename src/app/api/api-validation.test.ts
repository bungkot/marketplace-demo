import { describe, expect, it } from "vitest";
import { GET as getListing } from "./listings/[id]/route";
import {
  GET as getListings,
  POST as createListing,
} from "./listings/route";
import {
  GET as getMessages,
  POST as createMessage,
} from "./messages/route";
import { POST as uploadImage } from "./upload/route";

function sameOriginJsonRequest(url: string, method: string, body: string): Request {
  return new Request(url, {
    method,
    headers: {
      "content-type": "application/json",
      host: "marketplace.test",
      origin: "http://marketplace.test",
    },
    body,
  });
}

describe("marketplace API validation responses", () => {
  it("rejects invalid listing filters before reaching Supabase", async () => {
    const response = await getListings(
      new Request(
        "http://marketplace.test/api/listings?minPrice=200&maxPrice=100",
      ),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_QUERY" },
    });
  });

  it("rejects non-UUID listing IDs", async () => {
    const response = await getListing(
      new Request("http://marketplace.test/api/listings/not-a-uuid"),
      { params: Promise.resolve({ id: "not-a-uuid" }) },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_ID" },
    });
  });

  it("rejects over-posted listing fields before authentication", async () => {
    const response = await createListing(
      sameOriginJsonRequest(
        "http://marketplace.test/api/listings",
        "POST",
        JSON.stringify({
          title: "Camera",
          categoryId: "electronics",
          location: "Brooklyn",
          price: 10,
          sellerId: "untrusted",
        }),
      ),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "UNKNOWN_FIELD" },
    });
  });

  it("rejects cross-origin writes", async () => {
    const request = new Request("http://marketplace.test/api/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://attacker.test",
      },
      body: JSON.stringify({
        listingId: "550e8400-e29b-41d4-a716-446655440000",
        body: "Hello",
      }),
    });

    const response = await createMessage(request);

    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "FORBIDDEN" },
    });
  });

  it("limits JSON request bodies before parsing", async () => {
    const response = await createListing(
      sameOriginJsonRequest(
        "http://marketplace.test/api/listings",
        "POST",
        JSON.stringify({ title: "x".repeat(40_000) }),
      ),
    );

    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "PAYLOAD_TOO_LARGE" },
    });
  });

  it("requires a listing ID when reading messages", async () => {
    const response = await getMessages(
      new Request("http://marketplace.test/api/messages"),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_QUERY" },
    });
  });

  it("rejects invalid message payloads before authentication", async () => {
    const response = await createMessage(
      sameOriginJsonRequest(
        "http://marketplace.test/api/messages",
        "POST",
        JSON.stringify({
          listingId: "550e8400-e29b-41d4-a716-446655440000",
          body: " ",
        }),
      ),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_FIELD" },
    });
  });

  it("requires multipart form data for uploads", async () => {
    const response = await uploadImage(
      sameOriginJsonRequest(
        "http://marketplace.test/api/upload",
        "POST",
        JSON.stringify({}),
      ),
    );

    expect(response.status).toBe(415);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "UNSUPPORTED_MEDIA_TYPE" },
    });
  });
});
