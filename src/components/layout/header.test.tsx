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
  routerReplaceMock,
  routerRefreshMock,
  usePathnameMock,
  useRouterMock,
} = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  onAuthStateChangeMock: vi.fn(),
  signOutMock: vi.fn(),
  unsubscribeMock: vi.fn(),
  routerReplaceMock: vi.fn(),
  routerRefreshMock: vi.fn(),
  usePathnameMock: vi.fn(() => "/"),
  useRouterMock: vi.fn(() => ({
    replace: routerReplaceMock,
    refresh: routerRefreshMock,
  })),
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
  useRouter: useRouterMock,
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
    routerReplaceMock.mockReset();
    routerRefreshMock.mockReset();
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

  it("shows only Sign In on the public homepage while logged out", async () => {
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
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });

  it("hides auth actions on the sign-in and registration route", () => {
    usePathnameMock.mockReturnValue("/auth");

    render(<Header />);

    expect(screen.queryByRole("link", { name: "Sign In" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Create Listing" }),
    ).not.toBeInTheDocument();
  });

  it("shows Logout on authenticated non-home pages and signs out to the login page", async () => {
    const user = userEvent.setup();
    usePathnameMock.mockReturnValue("/category/electronics");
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
    expect(routerReplaceMock).toHaveBeenCalledWith("/auth");
    expect(routerRefreshMock).toHaveBeenCalledOnce();
  });
});
