import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const { createClientMock, exchangeCodeMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  exchangeCodeMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: createClientMock,
}));

afterEach(() => {
  vi.clearAllMocks();
});

describe("Supabase auth callback", () => {
  it("exchanges the confirmation code and returns to a safe local path", async () => {
    exchangeCodeMock.mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession: exchangeCodeMock },
    });

    const response = await GET(
      new Request(
        "http://localhost:3000/auth/callback?code=confirmation-code&next=%2Fcreate%2Fitem",
      ),
    );

    expect(exchangeCodeMock).toHaveBeenCalledWith("confirmation-code");
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/create/item",
    );
  });

  it("returns an error state when the callback has no code", async () => {
    const response = await GET(
      new Request("http://localhost:3000/auth/callback"),
    );

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/auth?error=callback",
    );
    expect(createClientMock).not.toHaveBeenCalled();
  });
});
