import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes } from "react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "./header";

const {
  getSessionMock,
  onAuthStateChangeMock,
  signOutMock,
  unsubscribeMock,
  usePathnameMock,
} = vi.hoisted(() => ({
    getSessionMock: vi.fn(),
    onAuthStateChangeMock: vi.fn(),
    signOutMock: vi.fn(),
    unsubscribeMock: vi.fn(),
    usePathnameMock: vi.fn(() => "/"),
  }));

vi.mock("next/link", () => ({
  default: ({
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props} />
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: usePathnameMock,
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseClient: () => ({
    auth: {
      getSession: getSessionMock,
      onAuthStateChange: onAuthStateChangeMock,
      signOut: signOutMock,
    },
  }),
}));

let authStateChangeListener:
  | ((event: AuthChangeEvent, session: Session | null) => void)
  | undefined;

describe("Header auth actions", () => {
  beforeEach(() => {
    authStateChangeListener = undefined;
    usePathnameMock.mockReturnValue("/");
    signOutMock.mockReset();
    getSessionMock.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    onAuthStateChangeMock.mockImplementation(
      (
        listener: (
          event: AuthChangeEvent,
          session: Session | null,
        ) => void,
      ) => {
        authStateChangeListener = listener;
        return {
          data: { subscription: { unsubscribe: unsubscribeMock } },
        };
      },
    );
  });

  it("shows only Sign In while logged out and Create Listing after auth changes", async () => {
    render(<Header />);

    expect(await screen.findByRole("link", { name: "Sign In" })).toHaveAttribute(
      "href",
      "/auth",
    );
    expect(
      screen.queryByRole("link", { name: "Create Listing" }),
    ).not.toBeInTheDocument();

    act(() => {
      authStateChangeListener?.("SIGNED_IN", {
        user: { id: "buyer-id" },
      } as Session);
    });

    expect(
      await screen.findByRole("link", { name: "Create Listing" }),
    ).toHaveAttribute("href", "/create");
    expect(screen.queryByRole("link", { name: "Sign In" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
  });

  it("hides auth actions on the sign-in and registration route", () => {
    usePathnameMock.mockReturnValue("/auth");

    render(<Header />);

    expect(screen.queryByRole("link", { name: "Sign In" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Create Listing" }),
    ).not.toBeInTheDocument();
  });

  it("shows a red Logout button on listing creation pages and signs out", async () => {
    const user = userEvent.setup();
    usePathnameMock.mockReturnValue("/create/item");
    getSessionMock.mockResolvedValue({
      data: { session: { user: { id: "buyer-id" } } },
      error: null,
    });
    signOutMock.mockImplementation(async () => {
      authStateChangeListener?.("SIGNED_OUT", null);
      return { error: null };
    });

    render(<Header />);

    const logoutButton = await screen.findByRole("button", { name: "Logout" });
    expect(logoutButton).toHaveClass("bg-destructive", "text-white");
    expect(
      screen.queryByRole("link", { name: "Create Listing" }),
    ).not.toBeInTheDocument();

    await user.click(logoutButton);

    expect(signOutMock).toHaveBeenCalledOnce();
    expect(await screen.findByRole("link", { name: "Sign In" })).toHaveAttribute(
      "href",
      "/auth",
    );
  });
});
