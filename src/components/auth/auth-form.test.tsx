import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthForm } from "./auth-form";

const { replaceMock, refreshMock, signInMock, signUpMock } = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
  signInMock: vi.fn(),
  signUpMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseClient: () => ({
    auth: {
      signInWithPassword: signInMock,
      signUp: signUpMock,
    },
  }),
}));

afterEach(() => {
  vi.clearAllMocks();
});

describe("AuthForm", () => {
  it("signs in and returns to the requested internal page", async () => {
    const user = userEvent.setup();
    signInMock.mockResolvedValue({ error: null });
    render(<AuthForm redirectTo="/create/item" />);

    await user.type(screen.getByLabelText("Email"), "buyer@example.test");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(signInMock).toHaveBeenCalledWith({
      email: "buyer@example.test",
      password: "password123",
    });
    expect(replaceMock).toHaveBeenCalledWith("/create/item");
    expect(refreshMock).toHaveBeenCalled();
  });

  it("creates an account and tells users to confirm their email", async () => {
    const user = userEvent.setup();
    signUpMock.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    render(<AuthForm redirectTo="/item/listing-id" />);

    await user.click(
      screen.getByRole("button", { name: "Create an account" }),
    );
    await user.type(screen.getByLabelText("Display name"), "Marketplace buyer");
    await user.type(screen.getByLabelText("Email"), "buyer@example.test");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(signUpMock).toHaveBeenCalledWith({
      email: "buyer@example.test",
      password: "password123",
      options: {
        data: { display_name: "Marketplace buyer" },
        emailRedirectTo: expect.stringContaining(
          "/auth/callback?next=%2Fitem%2Flisting-id",
        ),
      },
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Check your email for a link to confirm your account.",
    );
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
