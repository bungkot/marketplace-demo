import { describe, expect, it } from "vitest";
import {
  formatMarketplacePrice,
  getMarketplaceItemById,
  getMarketplaceItems,
} from "./items";

describe("getMarketplaceItems", () => {
  it("returns all mock listings for browse-all", () => {
    const items = getMarketplaceItems("all");

    expect(items).toHaveLength(15);
    expect(items.map(({ id }) => id)).toContain("film-camera");
    expect(items.map(({ id }) => id)).toContain("headphones");
  });

  it("returns only listings for the selected category", () => {
    expect(
      getMarketplaceItems("electronics").map(({ id }) => id),
    ).toEqual(["film-camera", "espresso-maker"]);
  });

  it("returns no listings when a category has no sample data", () => {
    expect(getMarketplaceItems("home-improvement")).toEqual([]);
  });
});

describe("getMarketplaceItemById", () => {
  it("finds a sample listing by its route id", () => {
    expect(getMarketplaceItemById("film-camera")?.title).toBe(
      "Vintage film camera",
    );
  });

  it("returns undefined for an unknown listing id", () => {
    expect(getMarketplaceItemById("missing-listing")).toBeUndefined();
  });
});

describe("formatMarketplacePrice", () => {
  it("formats USD prices with thousands separators and no cents", () => {
    expect(formatMarketplacePrice(1850)).toBe("$1,850");
  });

  it("labels zero-priced listings as free", () => {
    expect(formatMarketplacePrice(0)).toBe("Free");
  });
});
