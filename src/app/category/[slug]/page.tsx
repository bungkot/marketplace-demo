import { Suspense } from "react";
import { notFound } from "next/navigation";
import { marketplaceCategories } from "@/lib/marketplace-categories";
import { MarketplaceBrowser } from "@/components/marketplace/marketplace-browser";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ search?: string | string[] }>;
};

export function generateStaticParams() {
  return marketplaceCategories
    .filter(({ id }) => id !== "all")
    .map(({ id }) => ({ slug: id }));
}

export default function CategoryPage(props: CategoryPageProps) {
  return (
    <Suspense
      fallback={
        <main id="main-content" className="flex-1 bg-background" tabIndex={-1}>
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
            <p role="status">Loading category…</p>
          </div>
        </main>
      }
    >
      <CategoryContent {...props} />
    </Suspense>
  );
}

async function CategoryContent({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ slug }, { search }] = await Promise.all([params, searchParams]);
  const category = marketplaceCategories.find(({ id }) => id === slug);

  if (!category || category.id === "all") {
    notFound();
  }

  return (
    <MarketplaceBrowser
      categoryId={category.id}
      search={Array.isArray(search) ? search[0] : search}
    />
  );
}
