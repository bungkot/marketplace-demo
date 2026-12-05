import { Suspense } from "react";
import { ListingDetail } from "@/components/marketplace/listing-detail";

type ItemPageProps = {
  params: Promise<{ id: string }>;
};

export default function ItemPage({ params }: ItemPageProps) {
  return (
    <Suspense
      fallback={
        <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
            <p role="status">Loading listing…</p>
          </div>
        </main>
      }
    >
      <ItemContent params={params} />
    </Suspense>
  );
}

async function ItemContent({ params }: ItemPageProps) {
  const { id } = await params;
  return <ListingDetail id={id} />;
}
