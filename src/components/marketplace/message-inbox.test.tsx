import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MessageInbox } from "./message-inbox";
import { MessageLink } from "./message-link";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MessageInbox", () => {
  it("shows buyer messages and loads older messages", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          data: [
            {
              id: "message-1",
              listingId: "550e8400-e29b-41d4-a716-446655440000",
              listingTitle: "Vintage camera",
              senderId: "buyer-1",
              senderName: "Camera buyer",
              body: "Is this still available?",
              readAt: null,
              createdAt: "2026-12-05T10:00:00.000Z",
            },
          ],
          pagination: { limit: 50, offset: 0, total: 2, unreadTotal: 2 },
        }),
      )
      .mockResolvedValueOnce(
        Response.json({
          data: [
            {
              id: "message-2",
              listingId: "550e8400-e29b-41d4-a716-446655440000",
              listingTitle: "Vintage camera",
              senderId: "buyer-2",
              senderName: "Another buyer",
              body: "Can I pick this up today?",
              readAt: null,
              createdAt: "2026-12-04T10:00:00.000Z",
            },
          ],
          pagination: { limit: 50, offset: 1, total: 2, unreadTotal: 2 },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<MessageInbox />);

    expect(await screen.findByText("Is this still available?")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Camera buyer" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Messages" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Vintage camera" })).toHaveAttribute(
      "href",
      "/item/550e8400-e29b-41d4-a716-446655440000",
    );

    await user.click(screen.getByRole("button", { name: "Load older messages" }));

    expect(await screen.findByText("Can I pick this up today?")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/messages/inbox?limit=50&offset=1",
      undefined,
    );
  });

  it("offers sign-in instead of presenting an unauthenticated inbox as empty", async () => {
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

    render(<MessageInbox />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sign in to perform this action.",
    );
    expect(
      screen.getByRole("link", { name: "Sign in" }),
    ).toHaveAttribute("href", "/auth?next=%2Fcreate");
    expect(screen.queryByText("No messages yet")).not.toBeInTheDocument();
  });

  it("allows sellers to expand a long message", async () => {
    const user = userEvent.setup();
    const body = "Could you share more details? ".repeat(10);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          data: [
            {
              id: "message-1",
              listingId: null,
              listingTitle: "Listing unavailable",
              senderId: "buyer-1",
              senderName: "Camera buyer",
              body,
              readAt: null,
              createdAt: "2026-12-05T10:00:00.000Z",
            },
          ],
          pagination: { limit: 50, offset: 0, total: 1, unreadTotal: 1 },
        }),
      ),
    );

    render(<MessageInbox />);

    const summary = await screen.findByText("Read full message");
    const disclosure = summary.closest("details");
    if (!disclosure) {
      throw new Error("Message disclosure was not rendered.");
    }

    await user.click(summary);

    expect(disclosure).toHaveAttribute("open");
    expect(
      within(disclosure).getByText(/Could you share more details\?/),
    ).toBeVisible();
  });

  it("allows a message to be selected and read in the dedicated inbox", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn()
        .mockResolvedValueOnce(Response.json({
          data: [
            {
              id: "message-1",
              listingId: "550e8400-e29b-41d4-a716-446655440000",
              listingTitle: "Vintage camera",
              senderId: "buyer-1",
              senderName: "Camera buyer",
              body: "Could you share more details?",
              readAt: null,
              createdAt: "2026-12-05T10:00:00.000Z",
            },
          ],
          pagination: { limit: 50, offset: 0, total: 1, unreadTotal: 1 },
        }))
        .mockResolvedValueOnce(
          Response.json({
            data: {
              id: "message-1",
              readAt: "2026-12-06T12:30:00.000Z",
            },
          }),
        ),
    );

    render(<MessageInbox selectable />);

    await user.click(
      await screen.findByRole("button", { name: "Open message from Camera buyer" }),
    );

    expect(
      screen.getByRole("region", { name: "Message from Camera buyer" }),
    ).toHaveTextContent("Could you share more details?");
    expect(screen.queryByLabelText("1 unread message")).not.toBeInTheDocument();
    expect(fetch).toHaveBeenLastCalledWith("/api/messages/message-1", {
      method: "PATCH",
    });
  });

  it("shows the inbox count on the header message link", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          data: [],
          pagination: { limit: 1, offset: 0, total: 1, unreadTotal: 1 },
        }),
      ),
    );
    render(<MessageLink />);

    expect(
      await screen.findByRole("link", { name: "Messages, 1 message" }),
    ).toHaveAttribute("href", "/messages");
  });
});
