import { beforeEach, describe, expect, it, vi } from "vitest";

const { createServerClient, getAll, set } = vi.hoisted(() => ({
  createServerClient: vi.fn(() => ({ from: vi.fn() })),
  getAll: vi.fn(() => []),
  set: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient,
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    getAll,
    set,
  })),
}));

describe("createServerSupabaseClient", () => {
  beforeEach(() => {
    vi.resetModules();
    createServerClient.mockClear();
    getAll.mockClear();
    set.mockClear();
  });

  it("returns a configuration error when public values are missing", async () => {
    const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const previousKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    try {
      const { createServerSupabaseClient } = await import("./server");
      await expect(
        createServerSupabaseClient(new Headers()),
      ).rejects.toMatchObject({
        status: 503,
        code: "SUPABASE_NOT_CONFIGURED",
      });
      expect(createServerClient).not.toHaveBeenCalled();
    } finally {
      if (previousUrl === undefined) {
        delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      } else {
        process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
      }

      if (previousKey === undefined) {
        delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      } else {
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousKey;
      }
    }
  });

  it("creates a server client with .env.local and cookie adapters", async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    expect(url).toMatch(/^https:\/\/.+\.supabase\.co$/);
    expect(publishableKey).toBeTruthy();

    const { createServerSupabaseClient } = await import("./server");
    const responseHeaders = new Headers();
    const client = await createServerSupabaseClient(responseHeaders);

    expect(client).toBeDefined();
    expect(createServerClient).toHaveBeenCalledTimes(1);
    expect(createServerClient).toHaveBeenCalledWith(
      url,
      publishableKey,
      expect.objectContaining({
        cookies: expect.objectContaining({
          getAll: expect.any(Function),
          setAll: expect.any(Function),
        }),
      }),
    );
  });
});
