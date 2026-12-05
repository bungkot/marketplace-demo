import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CreateListingForm } from "./create-listing-form";
import { listingTypes } from "./listing-types";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} />,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  pushMock.mockReset();
});

describe("CreateListingForm", () => {
  it("creates a listing and uploads each selected image", async () => {
    const user = userEvent.setup();
    const nativeUrl = globalThis.URL;
    vi.stubGlobal(
      "URL",
      Object.assign(nativeUrl, {
        createObjectURL: vi.fn(() => "blob:listing-photo"),
        revokeObjectURL: vi.fn(),
      }),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json(
          { data: { id: "550e8400-e29b-41d4-a716-446655440000" } },
          { status: 201 },
        ),
      )
      .mockResolvedValueOnce(
        Response.json({ data: { id: "image-id" } }, { status: 201 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<CreateListingForm listingType={listingTypes[1]} />);

    await user.type(screen.getByLabelText("Title"), "City bicycle");
    await user.type(screen.getByLabelText("Price (USD)"), "120");
    await user.type(screen.getByLabelText("Location"), "Brooklyn, NY");
    await user.type(
      screen.getByLabelText("Description"),
      "A reliable city bike.",
    );
    await user.upload(
      screen.getByLabelText(/Photos/),
      new File(["photo"], "bike.png", { type: "image/png" }),
    );
    await user.click(screen.getByRole("button", { name: "Publish listing" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Listing created. Opening its detail page…",
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/listings",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          title: "City bicycle",
          categoryId: "vehicles",
          price: 120,
          location: "Brooklyn, NY",
          description: "A reliable city bike.",
          status: "active",
        }),
      }),
    );

    const uploadRequest = fetchMock.mock.calls[1][1] as RequestInit;
    const uploadBody = uploadRequest.body as FormData;
    expect(fetchMock.mock.calls[1][0]).toBe("/api/upload");
    expect(uploadRequest.method).toBe("POST");
    expect(uploadBody.get("listingId")).toBe(
      "550e8400-e29b-41d4-a716-446655440000",
    );
    expect(uploadBody.get("file")).toMatchObject({ name: "bike.png" });
    expect(pushMock).toHaveBeenCalledWith(
      "/item/550e8400-e29b-41d4-a716-446655440000",
    );
  });

  it("shows an authentication error without claiming the listing was created", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          {
            error: {
              code: "UNAUTHENTICATED",
              message: "Sign in to perform this action.",
            },
          },
          { status: 401 },
        ),
      ),
    );

    render(<CreateListingForm listingType={listingTypes[1]} />);
    await user.type(screen.getByLabelText("Title"), "City bicycle");
    await user.type(screen.getByLabelText("Price (USD)"), "120");
    await user.type(screen.getByLabelText("Location"), "Brooklyn, NY");
    await user.type(
      screen.getByLabelText("Description"),
      "A reliable city bike.",
    );
    await user.click(screen.getByRole("button", { name: "Publish listing" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sign in to perform this action.",
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
