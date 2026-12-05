import { Suspense } from "react";
import { marketplaceCategories } from "@/lib/marketplace-categories";
import { MarketplaceBrowser } from "@/components/marketplace/marketplace-browser";

type MarketplacePageProps = {
  searchParams: Promise<{
    category?: string | string[];
    search?: string | string[];
  }>;
};

export default function MarketplacePage(props: MarketplacePageProps) {
  return (
    <Suspense fallback={<MarketplaceBrowser categoryId="all" />}>
      <MarketplaceContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function MarketplaceContent({ searchParams }: MarketplacePageProps) {
  const { category, search } = await searchParams;
  const categoryId = Array.isArray(category) ? category[0] : category;
  const searchTerm = Array.isArray(search) ? search[0] : search;
  const selectedCategory = marketplaceCategories.find(
    ({ id }) => id === categoryId,
  ) ?? marketplaceCategories[0];

  return (
    <MarketplaceBrowser categoryId={selectedCategory.id} search={searchTerm} />
  );
}
