import { describe, expect, it } from "vitest";
import { formatMarketplacePrice } from "./items";

describe("formatMarketplacePrice", () => {
  it("formats USD prices, including cents", () => {
    expect(formatMarketplacePrice(1850)).toBe("$1,850");
    expect(formatMarketplacePrice(25.5)).toBe("$25.50");
  });

  it("labels zero-priced listings as free", () => {
    expect(formatMarketplacePrice(0)).toBe("Free");
  });
});
