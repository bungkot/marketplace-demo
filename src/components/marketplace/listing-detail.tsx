"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ImageIcon, MapPin } from "lucide-react";
import { marketplaceCategories } from "@/components/layout/sidebar";
import {
  formatMarketplaceDate,
  formatMarketplacePrice,
} from "@/components/marketplace/items";
import { MessageSellerForm } from "@/components/marketplace/message-seller-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ApiRequestError,
  getApiErrorMessage,
  requestApi,
} from "@/lib/api/client";
import type { ListingApiItem } from "@/lib/api/listing-response";

type ListingDetailProps = {
  id: string;
};

type ListingDetailResult = {
  key: string;
  listing: ListingApiItem | null;
  error: string | null;
  isNotFound: boolean;
};

export function ListingDetail({ id }: ListingDetailProps) {
  const [result, setResult] = useState<ListingDetailResult | null>(null);
  const [requestNumber, setRequestNumber] = useState(0);
  const requestKey = JSON.stringify([id, requestNumber]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadListing() {
      try {
        const result = await requestApi<{ data: ListingApiItem }>(
          `/api/listings/${encodeURIComponent(id)}`,
          { signal: controller.signal },
        );

        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            listing: result.data,
            error: null,
            isNotFound: false,
          });
        }
      } catch (requestError) {
        if (controller.signal.aborted) {
          return;
        }

        const missing =
          requestError instanceof ApiRequestError &&
          (requestError.status === 404 || requestError.code === "INVALID_ID");
        setResult({
          key: requestKey,
          listing: null,
          error: missing
            ? "This listing could not be found."
            : getApiErrorMessage(requestError),
          isNotFound: missing,
        });
      }
    }

    void loadListing();
    return () => controller.abort();
  }, [id, requestKey]);

  const currentResult = result?.key === requestKey ? result : null;

  if (!currentResult) {
    return (
      <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
            Loading listing…
          </p>
        </div>
      </main>
    );
  }

  if (currentResult.error || !currentResult.listing) {
    return (
      <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          <Link href="/" className={cn(buttonVariants({ variant: "ghost" }), "-ml-3")}>
            <ArrowLeft aria-hidden="true" data-icon="inline-start" />
            Back to Marketplace
          </Link>
          <Card className="mt-5">
            <CardHeader>
              <CardTitle role="heading" aria-level={1}>
                {currentResult.isNotFound
                  ? "Listing not found"
                  : "Unable to load listing"}
              </CardTitle>
              <CardDescription role="alert">
                {currentResult.error ?? "The listing could not be loaded."}
              </CardDescription>
            </CardHeader>
            {!currentResult.isNotFound ? (
              <CardContent>
                <button
                  type="button"
                  className={cn(buttonVariants({ variant: "outline" }))}
                  onClick={() => setRequestNumber((current) => current + 1)}
                >
                  Try again
                </button>
              </CardContent>
            ) : null}
          </Card>
        </div>
      </main>
    );
  }

  const listing = currentResult.listing;
  const category = marketplaceCategories.find(
    ({ id: categoryId }) => categoryId === listing.categoryId,
  );
  const categoryHref = category ? `/category/${category.id}` : "/";
  const image = listing.images[0];
  const sellerName = listing.seller?.displayName ?? "Marketplace seller";

  return (
    <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
        <Link
          href={categoryHref}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "-ml-3 no-underline",
          )}
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          Back to {category?.label ?? "Marketplace"}
        </Link>

        <article className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:items-start">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-muted">
            {image ? (
              <Image
                src={image.url}
                alt={listing.title}
                fill
                unoptimized
                priority
                sizes="(min-width: 1024px) 58vw, 100vw"
                className="object-cover"
              />
            ) : (
              <ImageIcon
                aria-hidden="true"
                className="size-12 text-muted-foreground"
              />
            )}
          </div>

          <div>
            <p className="text-xl font-bold tracking-tight">
              {formatMarketplacePrice(listing.price)}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {listing.title}
            </h1>
            <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin aria-hidden="true" className="size-4 shrink-0" />
              <span>{listing.location}</span>
              <span aria-hidden="true">·</span>
              <span>{formatMarketplaceDate(listing.createdAt)}</span>
            </p>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle role="heading" aria-level={2}>
                  About this item
                </CardTitle>
                <CardDescription>Details from the seller</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-6">
                  {listing.description || "No description provided."}
                </p>
                <dl className="mt-5 grid gap-4 border-t pt-4 text-sm">
                  <div>
                    <dt className="font-medium">Category</dt>
                    <dd className="mt-1 text-muted-foreground">
                      {category ? (
                        <Link
                          href={categoryHref}
                          className="underline underline-offset-4 hover:text-primary"
                        >
                          {category.label}
                        </Link>
                      ) : (
                        listing.category?.name ?? "Marketplace"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Listed</dt>
                    <dd className="mt-1 text-muted-foreground">
                      {formatMarketplaceDate(listing.createdAt)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle role="heading" aria-level={2}>
                  Seller information
                </CardTitle>
                <CardDescription>Seller profile</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="font-semibold">{sellerName}</p>
              </CardContent>
            </Card>

            {listing.status === "active" && listing.seller ? (
              <div className="mt-4">
                <MessageSellerForm
                  listingId={listing.id}
                  sellerName={sellerName}
                />
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Messaging is unavailable for this listing.
              </p>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
