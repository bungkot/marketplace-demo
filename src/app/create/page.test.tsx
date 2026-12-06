import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    href,
    ...props
  }: ComponentProps<"a"> & { href: string }) => <a href={href} {...props} />,
}));

vi.mock("@/components/marketplace/message-inbox", () => ({
  MessageInbox: () => (
    <section>
      <h2>Messages</h2>
    </section>
  ),
}));

import CreateListingPage from "./page";

describe("CreateListingPage", () => {
  it("shows the seller inbox on the create listing page", () => {
    render(<CreateListingPage />);

    expect(
      screen.getByRole("heading", { name: "Choose listing type" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Messages" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Messages" }),
    ).toHaveAttribute("href", "#buyer-messages-heading");
    expect(
      screen.getByText("Your listings").closest('[aria-disabled="true"]'),
    ).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "Choose listing type" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Create multiple listings")).toBeInTheDocument();
  });
});
