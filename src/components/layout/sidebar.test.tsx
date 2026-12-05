import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { CategoryDrawer } from "./sidebar";

vi.mock("next/link", () => ({
  default: ({
    href,
    onClick,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
      }}
    />
  ),
}));

describe("CategoryDrawer", () => {
  it("opens the category drawer and closes it after choosing a category", async () => {
    const user = userEvent.setup();

    render(<CategoryDrawer selectedCategoryId="vehicles" />);

    const trigger = screen.getByRole("button", {
      name: "Open marketplace categories",
    });
    expect(trigger).toHaveTextContent("Vehicles");

    await user.click(trigger);

    const dialog = await screen.findByRole("dialog", {
      name: "Marketplace categories",
    });
    expect(
      within(dialog).getByRole("link", { name: "Vehicles" }),
    ).toHaveAttribute("aria-current", "page");

    await user.click(within(dialog).getByRole("link", { name: "Electronics" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
