import { Suspense } from "react";
import { Sidebar, marketplaceCategories } from "@/components/layout/sidebar";
import { ItemGrid } from "@/components/marketplace/item-grid";

type MarketplacePageProps = {
  searchParams: Promise<{ category?: string | string[] }>;
};

export default function MarketplacePage(props: MarketplacePageProps) {
  return (
    <Suspense fallback={<MarketplaceLayout selectedCategoryId="all" />}>
      <MarketplaceContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function MarketplaceContent({ searchParams }: MarketplacePageProps) {
  const { category } = await searchParams;
  const selectedCategory = marketplaceCategories.find(
    ({ id }) => id === category,
  ) ?? marketplaceCategories[0];

  return <MarketplaceLayout selectedCategoryId={selectedCategory.id} />;
}

function MarketplaceLayout({
  selectedCategoryId,
}: {
  selectedCategoryId: string;
}) {
  const selectedCategory =
    marketplaceCategories.find(({ id }) => id === selectedCategoryId) ??
    marketplaceCategories[0];

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Sidebar selectedCategoryId={selectedCategory.id} />
      <main
        id="main-content"
        className="min-w-0 flex-1 bg-muted/30"
        tabIndex={-1}
      >
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          <p className="text-sm font-semibold text-primary">
            Your local marketplace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            {selectedCategory.id === "all"
              ? "Discover something new"
              : selectedCategory.label}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Find great items and local favorites from your community.
          </p>

          <section aria-labelledby="listing-heading" className="mt-8">
            <div className="mb-5">
              <h2
                id="listing-heading"
                className="text-xl font-bold tracking-tight"
              >
                Today&apos;s picks
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Find something special nearby.
              </p>
            </div>
            <ItemGrid categoryId={selectedCategory.id} />
          </section>
        </div>
      </main>
    </div>
  );
}
