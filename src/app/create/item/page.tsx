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
    <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
        <Link
          href="/create"
          className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Choose another listing type
        </Link>
        <div className="mt-6">
          <p className="text-sm font-semibold text-primary">New listing</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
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
    <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
        <Card>
          <CardHeader>
            <CardTitle>Create a listing</CardTitle>
            <CardDescription>Loading the listing form…</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </main>
  );
}
