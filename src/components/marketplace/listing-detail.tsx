"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ImageIcon, MapPin } from "lucide-react";
import { marketplaceCategories } from "@/lib/marketplace-categories";
import {
  formatMarketplaceDate,
  formatMarketplacePrice,
} from "@/components/marketplace/items";
import { MessageSellerForm } from "@/components/marketplace/message-seller-form";
import { BuyNowButton } from "@/components/marketplace/buy-now-button";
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
      <main id="main-content" className="flex-1 bg-background" tabIndex={-1}>
        <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-10">
          <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
            Loading listing…
          </p>
        </div>
      </main>
    );
  }

  if (currentResult.error || !currentResult.listing) {
    return (
      <main id="main-content" className="flex-1 bg-background" tabIndex={-1}>
        <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-10">
          <Link href="/" className={cn(buttonVariants({ variant: "ghost" }), "-ml-3")}>
            <ArrowLeft aria-hidden="true" data-icon="inline-start" />
            Back to Marketplace
          </Link>
          <Card className="mt-5 max-w-2xl">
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
    <main id="main-content" className="flex-1 bg-background" tabIndex={-1}>
      <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-10">
        <Link
          href={categoryHref}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-3 no-underline",
          )}
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          Back to {category?.label ?? "Marketplace"}
        </Link>

        <article className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(20rem,0.8fr)] lg:gap-8">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl border border-border/70 bg-muted lg:aspect-[1/1]">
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
                className="size-14 text-muted-foreground"
              />
            )}
          </div>

          <div className="lg:sticky lg:top-24">
            <Card className="gap-0">
              <CardHeader className="gap-3 px-5 pt-6 sm:px-7 sm:pt-8">
                <p className="text-2xl font-bold tracking-tight text-primary">
                  {formatMarketplacePrice(listing.price)}
                </p>
                <CardTitle
                  role="heading"
                  aria-level={1}
                  className="text-2xl font-bold tracking-tight sm:text-3xl"
                >
                  {listing.title}
                </CardTitle>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <MapPin
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                  <span>{listing.location}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatMarketplaceDate(listing.createdAt)}</span>
                </p>
                <Link
                  href={categoryHref}
                  className="w-fit rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80"
                >
                  {category?.label ?? listing.category?.name ?? "Marketplace"}
                </Link>
              </CardHeader>
              <CardContent className="flex flex-col gap-6 px-5 pb-6 sm:px-7 sm:pb-8">
                <div className="border-t border-border/70 pt-5">
                  <CardTitle
                    role="heading"
                    aria-level={2}
                    className="text-base font-semibold tracking-normal normal-case"
                  >
                    About this item
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Details from the seller
                  </CardDescription>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-foreground/90">
                    {listing.description || "No description provided."}
                  </p>
                  <dl className="mt-5 grid gap-3 border-t border-border/70 pt-4 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Category</dt>
                      <dd className="text-right font-medium">
                        {category ? (
                          <Link
                            href={categoryHref}
                            className="text-primary underline-offset-4 hover:underline"
                          >
                            {category.label}
                          </Link>
                        ) : (
                          listing.category?.name ?? "Marketplace"
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Listed</dt>
                      <dd className="text-right font-medium">
                        {formatMarketplaceDate(listing.createdAt)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex items-center gap-3 border-t border-border/70 pt-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {sellerName.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <CardTitle
                      role="heading"
                      aria-level={2}
                      className="text-base font-semibold tracking-normal normal-case"
                    >
                      Seller information
                    </CardTitle>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {sellerName}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            {listing.status === "active" ? (
              <div className="mt-5">
                <BuyNowButton listingId={listing.id} />
              </div>
            ) : (
              <p
                role="status"
                className="mt-5 rounded-2xl border border-border/70 bg-card p-5 text-sm text-muted-foreground"
              >
                {listing.status === "sold"
                  ? "This listing has been sold."
                  : "This listing is not available for purchase."}
              </p>
            )}
            {listing.status === "active" && listing.seller ? (
              <div className="mt-5">
                <MessageSellerForm
                  listingId={listing.id}
                  sellerName={sellerName}
                />
              </div>
            ) : (
              <p className="mt-5 rounded-2xl border border-border/70 bg-card p-5 text-sm text-muted-foreground">
                Messaging is unavailable for this listing.
              </p>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
