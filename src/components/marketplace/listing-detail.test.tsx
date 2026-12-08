import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ListingDetail } from "./listing-detail";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ListingDetail", () => {
  it("loads listing and seller details from the API", async () => {
    const listingId = "550e8400-e29b-41d4-a716-446655440000";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          data: {
            id: listingId,
            title: "Vintage film camera",
            description: "A camera in good condition.",
            price: 120,
            location: "Brooklyn, NY",
            status: "active",
            categoryId: "electronics",
            createdAt: "2024-05-16T12:00:00.000Z",
            updatedAt: "2024-05-16T12:00:00.000Z",
            category: { id: "electronics", name: "Electronics" },
            seller: { id: "seller-id", displayName: "Camera seller" },
            images: [
              {
                id: "image-id",
                objectPath: "seller/listing/camera.jpg",
                sortOrder: 0,
                url: "https://images.example.test/camera.jpg",
              },
            ],
          },
        }),
      ),
    );

    render(<ListingDetail id={listingId} />);

    expect(await screen.findByRole("heading", { name: "Vintage film camera" }))
      .toBeInTheDocument();
    expect(screen.getByText("A camera in good condition.")).toBeInTheDocument();
    expect(screen.getByText("Camera seller")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Message seller" }))
      .toBeInTheDocument();
  });

  it("shows a clear missing-listing state for API 404 responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { error: { code: "NOT_FOUND", message: "Listing not found." } },
          { status: 404 },
        ),
      ),
    );

    render(<ListingDetail id="550e8400-e29b-41d4-a716-446655440000" />);

    expect(
      await screen.findByRole("heading", { name: "Listing not found" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This listing could not be found.",
    );
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it("shows sold state without offering Buy Now", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          data: {
            id: "550e8400-e29b-41d4-a716-446655440000",
            title: "Sold camera",
            description: null,
            price: 120,
            location: "Brooklyn, NY",
            status: "sold",
            categoryId: "electronics",
            createdAt: "2024-05-16T12:00:00.000Z",
            updatedAt: "2024-05-16T12:00:00.000Z",
            category: { id: "electronics", name: "Electronics" },
            seller: { id: "seller-id", displayName: "Camera seller" },
            images: [],
          },
        }),
      ),
    );

    render(
      <ListingDetail id="550e8400-e29b-41d4-a716-446655440000" />,
    );

    expect(await screen.findByText("This listing has been sold."))
      .toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Buy Now" }))
      .not.toBeInTheDocument();
  });
});
