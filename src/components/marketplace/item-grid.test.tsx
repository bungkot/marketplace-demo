import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ItemGrid } from "./item-grid";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));

const listing = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  title: "Vintage film camera",
  description: "A film camera in good condition.",
  price: 120,
  location: "Brooklyn, NY",
  status: "active" as const,
  categoryId: "electronics",
  createdAt: "2024-05-16T12:00:00.000Z",
  updatedAt: "2024-05-16T12:00:00.000Z",
  category: { id: "electronics", name: "Electronics" },
  seller: { id: "seller-id", displayName: "Camera seller" },
  images: [
    {
      id: "image-id",
      objectPath: "seller/listing/image.jpg",
      sortOrder: 0,
      url: "https://images.example.test/camera.jpg",
    },
  ],
};

function installFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("ItemGrid", () => {
  it("loads real listings using the selected category and search term", async () => {
    const fetchMock = installFetch(
      Response.json({
        data: [listing],
        pagination: { limit: 50, offset: 0, total: 1 },
      }),
    );

    render(<ItemGrid categoryId="electronics" search="  camera  " />);

    const listings = await screen.findByRole("list", {
      name: "Marketplace listings",
    });
    expect(within(listings).getAllByRole("listitem")).toHaveLength(1);
    expect(
      within(listings).getByRole("heading", {
        name: "Vintage film camera",
      }),
    ).toBeInTheDocument();
    expect(within(listings).getByText("$120")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/listings?limit=50&category=electronics&search=camera",
      { signal: expect.any(AbortSignal) },
    );
  });

  it("shows loading and empty states for the API request", async () => {
    installFetch(
      Response.json({
        data: [],
        pagination: { limit: 50, offset: 0, total: 0 },
      }),
    );

    render(<ItemGrid categoryId="home-improvement" search="" />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading listings");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "No listings in this category yet.",
    );
  });

  it("shows API errors and can retry the request", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json(
          { error: { code: "UNAUTHENTICATED", message: "Sign in first." } },
          { status: 401 },
        ),
      )
      .mockResolvedValueOnce(
        Response.json({
          data: [listing],
          pagination: { limit: 50, offset: 0, total: 1 },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<ItemGrid categoryId="all" search="" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Sign in first.");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Vintage film camera" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("toggles the saved state accessibly", async () => {
    const user = userEvent.setup();
    installFetch(
      Response.json({
        data: [listing],
        pagination: { limit: 50, offset: 0, total: 1 },
      }),
    );

    render(<ItemGrid categoryId="all" search="" />);

    const saveButton = await screen.findByRole("button", {
      name: "Save Vintage film camera",
    });
    expect(saveButton).toHaveAttribute("aria-pressed", "false");

    await user.click(saveButton);

    const removeButton = screen.getByRole("button", {
      name: "Remove Vintage film camera from saved items",
    });
    expect(removeButton).toHaveAttribute("aria-pressed", "true");

    await user.click(removeButton);
    expect(
      screen.getByRole("button", { name: "Save Vintage film camera" }),
    ).toHaveAttribute("aria-pressed", "false");
  });
});
