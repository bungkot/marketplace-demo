import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "./redirect";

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
