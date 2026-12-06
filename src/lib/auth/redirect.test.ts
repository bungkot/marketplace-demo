import { describe, expect, it } from "vitest";
import { getSafeRedirectPath, getSignInRedirectUrl } from "./redirect";

describe("getSafeRedirectPath", () => {
  it("preserves safe internal paths and their query strings", () => {
    expect(getSafeRedirectPath("/create/item?type=vehicle")).toBe(
      "/create/item?type=vehicle",
    );
  });

  it.each([
    undefined,
    "https://attacker.example",
    "//attacker.example",
    "/\\attacker.example",
  ])("falls back to the home page for unsafe redirects: %s", (path) => {
    expect(getSafeRedirectPath(path)).toBe("/");
  });
});

describe("getSignInRedirectUrl", () => {
  it("preserves the protected route and query string as the sign-in destination", () => {
    expect(
      getSignInRedirectUrl(
        new URL("https://marketplace.example/category/electronics?search=lamp"),
      ).toString(),
    ).toBe(
      "https://marketplace.example/auth?next=%2Fcategory%2Felectronics%3Fsearch%3Dlamp",
    );
  });
});
