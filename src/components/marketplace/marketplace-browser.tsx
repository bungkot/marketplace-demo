import {
  CategoryDrawer,
  Sidebar,
} from "@/components/layout/sidebar";
import { marketplaceCategories } from "@/lib/marketplace-categories";
import { ItemGrid } from "@/components/marketplace/item-grid";

type MarketplaceBrowserProps = {
  categoryId: string;
  search?: string;
};

export function MarketplaceBrowser({
  categoryId,
  search,
}: MarketplaceBrowserProps) {
  const selectedCategory =
    marketplaceCategories.find(({ id }) => id === categoryId) ??
    marketplaceCategories[0];

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <Sidebar selectedCategoryId={selectedCategory.id} />
      <CategoryDrawer selectedCategoryId={selectedCategory.id} />
      <main
        id="main-content"
        className="min-w-0 flex-1 bg-background"
        tabIndex={-1}
      >
        <div className="mx-auto max-w-[1600px] px-4 py-7 sm:px-7 sm:py-10 xl:px-10">
          <div className="flex flex-col gap-5 border-b border-border/70 pb-7 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                Your local marketplace
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                {selectedCategory.id === "all"
                  ? "Discover something new"
                  : selectedCategory.label}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                Find great items and local favorites from your community.
              </p>
            </div>
            <span className="inline-flex w-fit items-center rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-secondary-foreground">
              Buy and sell locally
            </span>
          </div>

          <section aria-labelledby="listing-heading" className="mt-8 sm:mt-10">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="listing-heading"
                  className="text-xl font-bold tracking-tight sm:text-2xl"
                >
                  Today&apos;s picks
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Fresh finds from around your community.
                </p>
              </div>
            </div>
            <ItemGrid categoryId={selectedCategory.id} search={search ?? ""} />
          </section>
        </div>
      </main>
    </div>
  );
}
