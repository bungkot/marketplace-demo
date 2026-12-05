import { Suspense } from "react";
import { Store } from "lucide-react";
import { Sidebar, marketplaceCategories } from "@/components/layout/sidebar";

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

          <section
            aria-labelledby="marketplace-intro"
            className="mt-8 rounded-xl border bg-card p-6 sm:p-8"
          >
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Store aria-hidden="true" className="size-6" />
            </div>
            <h2
              id="marketplace-intro"
              className="mt-5 text-lg font-semibold tracking-tight"
            >
              A marketplace close to home
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Choose a category to start exploring. Listings will appear here
              when marketplace browsing is connected.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
