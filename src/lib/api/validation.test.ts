import { describe, expect, it } from "vitest";
import {
  parseListingFilters,
  parseListingInput,
  parseCheckoutAvailabilityQuery,
  parseCheckoutCreateInput,
  parseMessageInput,
  parseSellerEmailInput,
  parseUploadFormData,
  validateImageFile,
} from "./validation";

describe("API validation", () => {
  it("parses supported listing filters and bounded pagination", () => {
    expect(
      parseListingFilters(
        new URLSearchParams(
          "search=Camera&category=electronics&minPrice=0&maxPrice=250&sort=price-asc&limit=10&offset=20",
        ),
      ),
    ).toEqual({
      search: "Camera",
      categoryId: "electronics",
      location: undefined,
      minPrice: 0,
      maxPrice: 250,
      sort: "price-asc",
      limit: 10,
      offset: 20,
    });
  });

  it("rejects duplicate filters and inconsistent price ranges", () => {
    expect(() =>
      parseListingFilters(new URLSearchParams("category=vehicles&category=apparel")),
    ).toThrow("category may only be specified once.");
    expect(() =>
      parseListingFilters(new URLSearchParams("minPrice=20&maxPrice=10")),
    ).toThrow("minPrice cannot exceed maxPrice.");
  });

  it("normalizes listing input and rejects over-posted fields", () => {
    expect(
      parseListingInput({
        title: "  Camera  ",
        categoryId: "electronics",
        price: 20.5,
        location: " Brooklyn ",
      }),
    ).toEqual({
      title: "Camera",
      description: null,
      categoryId: "electronics",
      price: 20.5,
      location: "Brooklyn",
      status: "active",
    });

    expect(() =>
      parseListingInput({
        title: "Camera",
        categoryId: "electronics",
        price: 20,
        location: "Brooklyn",
        sellerId: "attacker-controlled",
      }),
    ).toThrow("Unknown field: sellerId.");
  });

  it("validates messages against the listing UUID and body limits", () => {
    expect(
      parseMessageInput({
        listingId: "550e8400-e29b-41d4-a716-446655440000",
        body: " Is this available? ",
      }),
    ).toEqual({
      listingId: "550e8400-e29b-41d4-a716-446655440000",
      body: "Is this available?",
    });

    expect(() =>
      parseMessageInput({
        listingId: "not-a-uuid",
        body: "Hello",
      }),
    ).toThrow("listingId must be a UUID.");
  });

  it("normalizes seller emails and rejects malformed or over-posted input", () => {
    expect(parseSellerEmailInput({ email: "  Seller@Example.com " })).toBe(
      "seller@example.com",
    );
    expect(() => parseSellerEmailInput({ email: "seller-at-example" })).toThrow(
      "Enter a valid seller email address.",
    );
    expect(() =>
      parseSellerEmailInput({
        email: "seller@example.com",
        stripeAccountId: "attacker-controlled",
      }),
    ).toThrow("Unknown field: stripeAccountId.");
  });

  it("accepts only a valid listing ID for checkout", () => {
    const listingId = "550e8400-e29b-41d4-a716-446655440000";
    expect(parseCheckoutCreateInput({ listingId })).toEqual({ listingId });
    expect(
      parseCheckoutAvailabilityQuery(
        new URLSearchParams(`listingId=${listingId}`),
      ),
    ).toBe(listingId);

    expect(() =>
      parseCheckoutCreateInput({ listingId: "not-a-uuid" }),
    ).toThrow("listingId must be a UUID.");
    expect(() =>
      parseCheckoutCreateInput({
        listingId,
        amount: 1,
        sellerStripeAccountId: "attacker-controlled",
      }),
    ).toThrow("Unknown field: amount.");
    expect(() =>
      parseCheckoutAvailabilityQuery(
        new URLSearchParams(`listingId=${listingId}&amount=1`),
      ),
    ).toThrow("Unknown query parameter: amount.");
  });

  it("accepts exactly one image file in the upload form", () => {
    const formData = new FormData();
    formData.set("listingId", "550e8400-e29b-41d4-a716-446655440000");
    formData.set(
      "file",
      new File(["GIF89a"], "photo.gif", { type: "image/gif" }),
    );

    expect(parseUploadFormData(formData)).toMatchObject({
      listingId: "550e8400-e29b-41d4-a716-446655440000",
      file: expect.any(File),
    });
  });

  it("checks image signatures instead of trusting the submitted MIME type", async () => {
    const validGif = new File(["GIF89a"], "photo.gif", { type: "image/gif" });
    await expect(validateImageFile(validGif)).resolves.toMatchObject({
      contentType: "image/gif",
      extension: "gif",
    });

    const mislabeledFile = new File(["not an image"], "photo.png", {
      type: "image/png",
    });
    await expect(validateImageFile(mislabeledFile)).rejects.toThrow(
      "The uploaded file does not match its image type.",
    );
  });
});
