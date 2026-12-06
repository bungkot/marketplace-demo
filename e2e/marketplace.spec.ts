import { expect, test, type Page, type Route } from "@playwright/test";

const cameraId = "550e8400-e29b-41d4-a716-446655440000";
const espressoId = "650e8400-e29b-41d4-a716-446655440000";
const guitarId = "750e8400-e29b-41d4-a716-446655440000";
const createdListingId = "850e8400-e29b-41d4-a716-446655440000";
const timestamp = "2024-05-16T12:00:00.000Z";

function makeListing(
  id: string,
  title: string,
  categoryId: string,
  price: number,
  location: string,
  description: string,
) {
  return {
    id,
    title,
    description,
    price,
    location,
    status: "active",
    categoryId,
    createdAt: timestamp,
    updatedAt: timestamp,
    category: { id: categoryId, name: categoryId },
    seller: { id: "seller-id", displayName: "Camera seller" },
    images: [
      {
        id: `image-${id}`,
        objectPath: `seller/${id}/camera.jpg`,
        sortOrder: 0,
        url: "https://storage.example.test/camera.jpg",
      },
    ],
  };
}

const initialListings = [
  makeListing(
    cameraId,
    "Vintage film camera",
    "electronics",
    120,
    "Brooklyn, NY",
    "Classic 35mm film camera in good working condition. Includes its lens, strap, and protective case.",
  ),
  makeListing(
    espressoId,
    "Compact espresso maker",
    "electronics",
    90,
    "Jersey City, NJ",
    "Compact espresso maker, cleaned and ready to use.",
  ),
  makeListing(
    guitarId,
    "Acoustic guitar",
    "musical-instruments",
    150,
    "Queens, NY",
    "Warm-sounding acoustic guitar in good condition.",
  ),
];

async function installApiMocks(page: Page) {
  const knownListings = new Map(
    initialListings.map((listing) => [listing.id, listing]),
  );

  await page.route("**/api/listings**", async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (request.method() === "POST") {
      const input = request.postDataJSON() as {
        title: string;
        categoryId: string;
        price: number;
        location: string;
        description: string;
      };
      const created = makeListing(
        createdListingId,
        input.title,
        input.categoryId,
        input.price,
        input.location,
        input.description,
      );
      knownListings.set(created.id, created);
      await route.fulfill({ status: 201, json: { data: created } });
      return;
    }

    if (url.pathname !== "/api/listings") {
      const id = url.pathname.split("/").at(-1) ?? "";
      const listing = knownListings.get(id);
      await route.fulfill(
        listing
          ? { status: 200, json: { data: listing } }
          : {
              status: id.includes("-")
                ? 404
                : 400,
              json: {
                error: {
                  code: id.includes("-") ? "NOT_FOUND" : "INVALID_ID",
                  message: "Listing not found.",
                },
              },
            },
      );
      return;
    }

    const category = url.searchParams.get("category");
    const search = url.searchParams.get("search")?.toLowerCase();
    const filtered = [...knownListings.values()].filter((listing) => {
      const categoryMatches = !category || listing.categoryId === category;
      const searchMatches = !search || listing.title.toLowerCase().includes(search);
      return categoryMatches && searchMatches;
    });

    await route.fulfill({
      status: 200,
      json: {
        data: filtered,
        pagination: {
          limit: Number(url.searchParams.get("limit") ?? 50),
          offset: 0,
          total: filtered.length,
        },
      },
    });
  });

  await page.route("**/api/upload", async (route: Route) => {
    await route.fulfill({
      status: 201,
      json: { data: { id: "uploaded-image-id" } },
    });
  });

  await page.route("**/api/messages", async (route: Route) => {
    await route.fulfill({
      status: 201,
      json: { data: { id: "message-id" } },
    });
  });

  await page.route("https://storage.example.test/**", async (route: Route) => {
    await route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"></svg>',
    });
  });
}

test.beforeEach(async ({ page }) => {
  await installApiMocks(page);
});

test("renders listings from the API and the marketplace shell", async ({
  page,
}) => {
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
  ).toHaveCount(3);

  const firstItemImage = page.getByRole("img", {
    name: "Vintage film camera",
  });
  const firstCard = page.getByRole("article").first();
  await expect(firstItemImage).toBeVisible();
  await expect(firstCard).toBeVisible();
});

test("provides an email sign-in and account creation page", async ({ page }) => {
  await page.goto("/auth?next=%2Fcreate%2Fitem");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Sign in or create an account",
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();

  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page.getByLabel("Display name")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Create account" }),
  ).toBeVisible();
});

test("category navigation filters API listings and marks the active category", async ({
  page,
}) => {
  await page.goto("/?category=electronics");

  await expect(page).toHaveURL(/\?category=electronics$/);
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

test("search submits a query and filters the API listings", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search Marketplace" });
  await search.fill("camera");
  await search.press("Enter");

  await expect(page).toHaveURL(/search=camera/);
  await expect(
    page.getByRole("heading", { name: "Vintage film camera" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: "Marketplace listings" })
      .getByRole("listitem"),
  ).toHaveCount(1);
});

test("listing detail links send logged-out visitors to sign-in", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View Vintage film camera" }).click();

  await expect(page).toHaveURL(
    new RegExp(`/auth\\?next=%2Fitem%2F${cameraId}$`),
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "Sign in or create an account" }),
  ).toBeVisible();
});

test("protected pages redirect to sign-in on mobile without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`/item/${cameraId}`);

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Sign in or create an account",
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/auth\\?next=%2Fitem%2F${cameraId}$`));

  const hasHorizontalOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test("the public homepage only offers Sign In to logged-out visitors", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Discover something new",
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign In" })).toHaveAttribute(
    "href",
    "/auth",
  );
  await expect(
    page.getByRole("link", { name: "Create Listing" }),
  ).toHaveCount(0);
});

test("direct links to category and creation pages require sign-in", async ({
  page,
}) => {
  for (const path of [
    "/category/electronics",
    "/create/item?type=vehicle",
  ]) {
    await page.goto(path);
    const expectedNext = encodeURIComponent(path);
    await expect(page).toHaveURL(
      new RegExp(`/auth\\?next=${expectedNext}$`),
    );
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Sign in or create an account",
      }),
    ).toBeVisible();
  }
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

test("shows an empty state for categories without listings", async ({
  page,
}) => {
  await page.goto("/?category=home-improvement");

  await expect(
    page.getByRole("heading", { level: 1, name: "Home improvement" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "No listings in this category yet." }),
  ).toHaveText("No listings in this category yet.");
});

test("uses one to five grid columns without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("list", { name: "Marketplace listings" }),
  ).toBeVisible();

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
