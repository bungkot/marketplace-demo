import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes } from "react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "./header";

const {
  getSessionMock,
  onAuthStateChangeMock,
  signOutMock,
  unsubscribeMock,
  routerReplaceMock,
  routerRefreshMock,
  useRouterMock,
} = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  onAuthStateChangeMock: vi.fn(),
  signOutMock: vi.fn(),
  unsubscribeMock: vi.fn(),
  routerReplaceMock: vi.fn(),
  routerRefreshMock: vi.fn(),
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
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          data: [],
          pagination: { limit: 1, offset: 0, total: 0, unreadTotal: 0 },
        }),
      ),
    );
    authStateChangeListener = undefined;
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

  it("shows Sign In inside the account menu while logged out", async () => {
    const user = userEvent.setup();
    render(<Header />);

    const accountButton = await screen.findByLabelText("Account");
    const headerActions = screen.getByRole("navigation", {
      name: "Header actions",
    });
    expect(
      [...headerActions.querySelectorAll("a, button, summary")].map((action) =>
        action.getAttribute("aria-label"),
      ).filter(Boolean),
    ).toEqual(["Messages", "Notifications", "Account"]);
    expect(
      screen.getByRole("link", { name: "Messages" }),
    ).toHaveAttribute("href", "/messages");
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("link", { name: "Create Listing" }),
    ).not.toBeInTheDocument();

    await user.click(accountButton);
    expect(await screen.findByRole("link", { name: "Sign In" })).toHaveAttribute(
      "href",
      "/auth",
    );
    expect(
      screen.getByRole("link", { name: "Seller payouts" }),
    ).toHaveAttribute("href", "/settings/stripe");

    act(() => {
      authStateChangeListener?.("SIGNED_IN", {
        user: { id: "buyer-id" },
      } as Session);
    });

    expect(await screen.findByRole("link", { name: "Create Listing" })).toHaveAttribute(
      "href",
      "/create",
    );
    expect(screen.getByRole("button", { name: /Profile/ })).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Sign In" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });

  it("keeps the account menu available on the sign-in route", async () => {
    const user = userEvent.setup();
    render(<Header />);

    await user.click(await screen.findByLabelText("Account"));
    expect(await screen.findByRole("link", { name: "Sign In" })).toHaveAttribute(
      "href",
      "/auth",
    );
  });

  it("shows Create Listing, Profile, and Logout in the account menu", async () => {
    const user = userEvent.setup();
    getSessionMock.mockResolvedValue({
      data: { session: { user: { id: "buyer-id" } } },
      error: null,
    });
    signOutMock.mockImplementation(async () => {
      authStateChangeListener?.("SIGNED_OUT", null);
      return { error: null };
    });

    render(<Header />);

    await user.click(await screen.findByLabelText("Account"));
    expect(
      await screen.findByRole("link", { name: "Create Listing" }),
    ).toHaveAttribute("href", "/create");
    expect(screen.getByRole("button", { name: /Profile/ })).toBeDisabled();
    const logoutButton = screen.getByRole("button", { name: "Logout" });

    await user.click(logoutButton);

    expect(signOutMock).toHaveBeenCalledOnce();
    expect(routerReplaceMock).toHaveBeenCalledWith("/auth");
    expect(routerRefreshMock).toHaveBeenCalledOnce();
  });
});
