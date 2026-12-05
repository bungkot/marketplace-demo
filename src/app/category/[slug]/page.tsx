import { notFound } from "next/navigation";
import { marketplaceCategories } from "@/components/layout/sidebar";
import { MarketplaceBrowser } from "@/components/marketplace/marketplace-browser";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return marketplaceCategories
    .filter(({ id }) => id !== "all")
    .map(({ id }) => ({ slug: id }));
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = marketplaceCategories.find(({ id }) => id === slug);

  if (!category || category.id === "all") {
    notFound();
  }

  return <MarketplaceBrowser categoryId={category.id} />;
}
