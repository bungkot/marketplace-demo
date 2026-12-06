import { describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(() => {
    throw new Error("Redirected");
  }),
}));

vi.mock("next/navigation", () => ({ redirect: redirectMock }));

import MessagesPage from "./page";

describe("MessagesPage", () => {
  it("redirects the old inbox URL to Create Listing", () => {
    expect(MessagesPage).toThrow("Redirected");
    expect(redirectMock).toHaveBeenCalledWith("/create");
  });
});
