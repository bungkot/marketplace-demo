import { describe, expect, it } from "vitest";
import { apiHandler } from "./http";

describe("apiHandler", () => {
  it("rethrows Next.js prerender interruptions", async () => {
    const error = Object.assign(new Error("prerender interrupted"), {
      digest: "NEXT_PRERENDER_INTERRUPTED",
    });
    const handler = apiHandler(async () => {
      throw error;
    });

    await expect(
      handler(new Request("https://marketplace.test/api/example")),
    ).rejects.toBe(error);
  });
});
