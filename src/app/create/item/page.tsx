import { Suspense } from "react";
import Link from "next/link";
import { CreateListingForm } from "@/components/marketplace/create-listing-form";
import { getListingType } from "@/components/marketplace/listing-types";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type CreateItemPageProps = {
  searchParams: Promise<{ type?: string | string[] }>;
};

export default function CreateItemPage(props: CreateItemPageProps) {
  return (
    <Suspense fallback={<CreateItemFallback />}>
      <CreateItemContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function CreateItemContent({ searchParams }: CreateItemPageProps) {
  const { type } = await searchParams;
  const listingType = getListingType(Array.isArray(type) ? type[0] : type);

  return (
    <main id="main-content" className="flex-1 bg-background" tabIndex={-1}>
      <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-8 sm:py-10">
        <Link
          href="/create"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <span aria-hidden="true">←</span>
          Choose another listing type
        </Link>
        <div className="mt-7 max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
            New listing
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            {listingType.id === "item"
              ? "Create an item listing"
              : `Create a ${listingType.label.toLowerCase()} listing`}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
            Fill in the basics to preview and publish your listing. You need an
            authenticated account to save it.
          </p>
        </div>
        <CreateListingForm listingType={listingType} />
      </div>
    </main>
  );
}

function CreateItemFallback() {
  return (
    <main id="main-content" className="flex-1 bg-background" tabIndex={-1}>
      <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-8 sm:py-10">
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Create a listing</CardTitle>
            <CardDescription>Loading the listing form…</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </main>
  );
}
