import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/\/_next\/image\?/, (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"></svg>',
    }),
  );
});

test("renders the marketplace shell and sample listings", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("banner")).toBeVisible();
  await expect(
    page.getByRole("searchbox", { name: "Search Marketplace" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Marketplace categories" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Discover something new",
    }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: "Marketplace listings" })
      .getByRole("listitem"),
  ).toHaveCount(15);

  const firstItemImage = page.getByRole("img", {
    name: "Vintage camera on a neutral background",
  });
  const initialScale = await firstItemImage.evaluate(
    (image) => getComputedStyle(image).scale,
  );
  await firstItemImage.hover();
  await expect
    .poll(() => firstItemImage.evaluate((image) => getComputedStyle(image).scale))
    .not.toBe(initialScale);
});

test("category navigation filters listings and marks the active category", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Electronics" }).click();

  await expect(page).toHaveURL(/\/category\/electronics$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Electronics" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Electronics" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page
      .getByRole("list", { name: "Marketplace listings" })
      .getByRole("listitem"),
  ).toHaveCount(2);
});

test("listing cards open their generated detail pages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View Vintage film camera" }).click();

  await expect(page).toHaveURL(/\/item\/film-camera$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Vintage film camera" }),
  ).toBeVisible();
  await expect(
    page.getByRole("article").getByText("$120", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("article").getByText("Brooklyn, NY", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to Electronics" }),
  ).toBeVisible();
});

test("create flow selects a listing type and previews form input", async ({
  page,
}) => {
  await page.goto("/create");

  await expect(
    page.getByRole("heading", { level: 1, name: "What would you like to list?" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Create vehicle listing" }).click();

  await expect(page).toHaveURL(/\/create\/item\?type=vehicle$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Create a vehicle listing" }),
  ).toBeVisible();

  await page.getByRole("textbox", { name: "Title" }).fill("City bike");
  await page.getByRole("spinbutton", { name: "Price (USD)" }).fill("0");
  await page.getByRole("textbox", { name: "Location" }).fill("Brooklyn, NY");
  await page
    .getByRole("textbox", { name: "Description" })
    .fill("Ready for a new ride.");
  await page.getByRole("button", { name: "Preview listing" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Preview ready: City bike — Free in Brooklyn, NY. This demo does not save listings.",
  );
});

test("unknown item and category routes show the not-found page", async ({
  page,
}) => {
  await page.goto("/item/missing-listing");
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();

  await page.goto("/category/not-a-category");
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
});

test("saved listing controls toggle their accessible state", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Save Vintage film camera" }).click();
  const removeButton = page.getByRole("button", {
    name: "Remove Vintage film camera from saved items",
  });
  await expect(removeButton).toHaveAttribute("aria-pressed", "true");

  await removeButton.click();
  await expect(
    page.getByRole("button", { name: "Save Vintage film camera" }),
  ).toHaveAttribute("aria-pressed", "false");
});

test("shows an empty state for categories without sample listings", async ({
  page,
}) => {
  await page.goto("/?category=home-improvement");

  await expect(
    page.getByRole("heading", { level: 1, name: "Home improvement" }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toHaveText(
    "No sample listings in this category yet.",
  );
});

test("uses one to five grid columns without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/");

  const expectedColumns = [
    { width: 375, columns: 1 },
    { width: 640, columns: 2 },
    { width: 1024, columns: 3 },
    { width: 1280, columns: 4 },
    { width: 1536, columns: 5 },
  ];

  for (const { width, columns } of expectedColumns) {
    await page.setViewportSize({ width, height: 900 });

    const layout = await page.evaluate(() => {
      const grid = document.querySelector(
        'main ul[aria-label="Marketplace listings"]',
      );

      if (!grid) {
        throw new Error("Marketplace listings grid was not rendered.");
      }

      return {
        columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length,
        hasHorizontalOverflow:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      };
    });

    expect(layout.columns, `grid columns at ${width}px`).toBe(columns);
    expect(layout.hasHorizontalOverflow, `overflow at ${width}px`).toBe(false);
  }
});
