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
    page.getByRole("heading", { name: "About this item" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Classic 35mm film camera in good working condition. Includes its lens, strap, and protective case.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText("Sample seller", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Member since 2022")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to Electronics" }),
  ).toBeVisible();

  await page.getByRole("textbox", { name: "Your name" }).fill("Casey Buyer");
  await page
    .getByRole("textbox", { name: "Your email" })
    .fill("casey@example.com");
  await page
    .getByRole("textbox", { name: "Message" })
    .fill("Hi, is the camera still available?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Your message is ready, but was not sent. Messaging is not connected in this demo.",
  );
});

test("message seller form requires a valid email address", async ({ page }) => {
  await page.goto("/item/film-camera");
  await page.getByRole("textbox", { name: "Your name" }).fill("Casey Buyer");
  const email = page.getByRole("textbox", { name: "Your email" });
  await email.fill("not-an-email");
  await page
    .getByRole("textbox", { name: "Message" })
    .fill("I would like to know more about this item.");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(email).toHaveJSProperty("validity.valid", false);
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("item detail remains readable without horizontal overflow on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/item/film-camera");

  await expect(
    page.getByRole("heading", { level: 1, name: "Vintage film camera" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Message seller" }),
  ).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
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

  await page.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Apparel" }).click();

  await page.locator('input[name="photos"]').setInputFiles({
    name: "bike.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="blue"/></svg>',
    ),
  });
  await expect(
    page.getByRole("list", { name: "Selected photos" }).getByRole("img", {
      name: "bike.svg",
    }),
  ).toBeVisible();

  await page.getByRole("textbox", { name: "Title" }).fill("City bike");
  await page.getByRole("spinbutton", { name: "Price (USD)" }).fill("0");
  await page.getByRole("textbox", { name: "Location" }).fill("Brooklyn, NY");
  await page
    .getByRole("textbox", { name: "Description" })
    .fill("Ready for a new ride.");
  await page
    .getByRole("textbox", { name: "Contact email" })
    .fill("seller@example.com");

  const livePreview = page.getByRole("region", { name: "Live preview" });
  await expect(
    livePreview.getByRole("heading", { name: "City bike" }),
  ).toBeVisible();
  await expect(livePreview.getByText("Apparel", { exact: true })).toBeVisible();
  await expect(livePreview.getByText("Free", { exact: true })).toBeVisible();
  await expect(livePreview.getByText("seller@example.com")).toBeVisible();

  await page.getByRole("button", { name: "Preview listing" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Preview ready. Your listing is not published or saved.",
  );

  await page.getByRole("button", { name: "Remove photo 1" }).click();
  await expect(
    page.getByRole("list", { name: "Selected photos" }),
  ).toHaveCount(0);
});

test("create form reports invalid email and rejects non-image uploads", async ({
  page,
}) => {
  await page.goto("/create/item");
  await page.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Electronics" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill("   ");
  await page.getByRole("spinbutton", { name: "Price (USD)" }).fill("25");
  await page.getByRole("textbox", { name: "Location" }).fill("Queens, NY");
  await page
    .getByRole("textbox", { name: "Description" })
    .fill("A lamp in good condition.");
  await page.getByRole("textbox", { name: "Contact email" }).fill("not-an-email");
  await page.locator('input[name="photos"]').setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an image"),
  });

  await expect(page.getByText("notes.txt: choose an image file.")).toBeVisible();
  await page.getByRole("button", { name: "Preview listing" }).click();
  await expect(
    page.getByText("Enter a valid email address to preview your listing."),
  ).toBeVisible();
  await expect(page.getByText("Enter a title for your listing.")).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("create form accepts a photo dropped onto the upload area", async ({
  page,
}) => {
  await page.goto("/create/item");

  await page.locator('input[name="photos"]').evaluate((input) => {
    const dropZone = input.closest("label");
    if (!dropZone) {
      throw new Error("The photo upload drop zone was not found.");
    }

    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(
      new File(["photo"], "dropped.png", { type: "image/png" }),
    );
    dropZone.dispatchEvent(
      new DragEvent("drop", {
        bubbles: true,
        cancelable: true,
        dataTransfer,
      }),
    );
  });

  await expect(
    page.getByRole("list", { name: "Selected photos" }).getByRole("img", {
      name: "dropped.png",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Live preview" }).getByRole("img", {
      name: "Preview of dropped.png",
    }),
  ).toBeVisible();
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
