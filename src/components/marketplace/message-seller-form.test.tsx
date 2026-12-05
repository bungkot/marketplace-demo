import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MessageSellerForm } from "./message-seller-form";

describe("MessageSellerForm", () => {
  it("sends a message and confirms the API success", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ data: { id: "message-id" } }, { status: 201 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MessageSellerForm
        listingId="550e8400-e29b-41d4-a716-446655440000"
        sellerName="Camera seller"
      />,
    );

    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "Is this still available?",
    );
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Your message was sent to Camera seller.",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/messages",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          listingId: "550e8400-e29b-41d4-a716-446655440000",
          body: "Is this still available?",
        }),
      }),
    );
  });

  it("shows authentication errors instead of a false success", async () => {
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

    render(
      <MessageSellerForm
        listingId="550e8400-e29b-41d4-a716-446655440000"
        sellerName="Camera seller"
      />,
    );
    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "Is this still available?",
    );
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sign in to perform this action.",
    );
    expect(
      screen.getByRole("link", { name: "Sign in to send a message" }),
    ).toHaveAttribute(
      "href",
      "/auth?next=%2Fitem%2F550e8400-e29b-41d4-a716-446655440000",
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
