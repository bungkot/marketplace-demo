import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ItemGrid } from "./item-grid";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));

describe("ItemGrid", () => {
  it("renders accessible listing cards with their price and location", () => {
    render(<ItemGrid categoryId="all" />);

    const listings = screen.getByRole("list", {
      name: "Marketplace listings",
    });

    expect(within(listings).getAllByRole("listitem")).toHaveLength(15);
    expect(
      within(listings).getByRole("heading", {
        name: "Vintage film camera",
      }),
    ).toBeInTheDocument();
    expect(within(listings).getByText("$1,850")).toBeInTheDocument();
    expect(within(listings).getByText("Free")).toBeInTheDocument();
    expect(
      within(listings).getByRole("img", {
        name: "Vintage camera on a neutral background",
      }),
    ).toBeInTheDocument();
  });

  it("shows only items in the selected category", () => {
    render(<ItemGrid categoryId="electronics" />);

    const listings = screen.getByRole("list", {
      name: "Marketplace listings",
    });

    expect(within(listings).getAllByRole("listitem")).toHaveLength(2);
    expect(
      within(listings).getByRole("heading", {
        name: "Compact espresso maker",
      }),
    ).toBeInTheDocument();
    expect(
      within(listings).queryByRole("heading", {
        name: "Vintage film camera",
      }),
    ).toBeInTheDocument();
    expect(
      within(listings).queryByRole("heading", {
        name: "City commuter bicycle",
      }),
    ).not.toBeInTheDocument();
  });

  it("renders an announced empty state when a category has no listings", () => {
    render(<ItemGrid categoryId="home-improvement" />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "No sample listings in this category yet.",
    );
    expect(
      screen.queryByRole("list", { name: "Marketplace listings" }),
    ).not.toBeInTheDocument();
  });

  it("toggles the saved state accessibly", async () => {
    const user = userEvent.setup();
    render(<ItemGrid categoryId="electronics" />);

    const saveButton = screen.getByRole("button", {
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
