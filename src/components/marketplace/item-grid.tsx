"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, ImageIcon, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMarketplaceDate, formatMarketplacePrice } from "@/components/marketplace/items";
import { getApiErrorMessage, requestApi } from "@/lib/api/client";
import type { ListingApiItem } from "@/lib/api/listing-response";

type ItemGridProps = {
  categoryId: string;
  search: string;
};

type ListingResult = {
  key: string;
  items: ListingApiItem[];
  error: string | null;
};

export function ItemGrid({ categoryId, search }: ItemGridProps) {
  const [savedItemIds, setSavedItemIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [result, setResult] = useState<ListingResult | null>(null);
  const [requestNumber, setRequestNumber] = useState(0);
  const requestKey = JSON.stringify([categoryId, search, requestNumber]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ limit: "50" });
    const normalizedSearch = search.trim();

    if (categoryId !== "all") {
      query.set("category", categoryId);
    }
    if (normalizedSearch) {
      query.set("search", normalizedSearch);
    }

    async function loadItems() {
      try {
        const result = await requestApi<{
          data: ListingApiItem[];
          pagination: { limit: number; offset: number; total: number };
        }>(`/api/listings?${query}`, { signal: controller.signal });

        if (!controller.signal.aborted) {
          setResult({ key: requestKey, items: result.data, error: null });
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            items: [],
            error: getApiErrorMessage(requestError),
          });
        }
      }
    }

    void loadItems();
    return () => controller.abort();
  }, [categoryId, requestKey, search]);

  const currentResult = result?.key === requestKey ? result : null;

  function toggleSaved(itemId: string) {
    setSavedItemIds((currentSavedItemIds) => {
      const nextSavedItemIds = new Set(currentSavedItemIds);

      if (nextSavedItemIds.has(itemId)) {
        nextSavedItemIds.delete(itemId);
      } else {
        nextSavedItemIds.add(itemId);
      }

      return nextSavedItemIds;
    });
  }

  if (!currentResult) {
    return (
      <p role="status" aria-live="polite" className="py-8 text-sm text-muted-foreground">
        Loading listings…
      </p>
    );
  }

  if (currentResult.error) {
    return (
      <div className="rounded-xl border bg-card px-5 py-6">
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load listings: {currentResult.error}
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={() => setRequestNumber((current) => current + 1)}
        >
          Try again
        </Button>
      </div>
    );
  }

  if (currentResult.items.length === 0) {
    return (
      <p
        role="status"
        className="rounded-xl border bg-card px-5 py-8 text-sm text-muted-foreground"
      >
        {search.trim()
          ? `No listings found for “${search.trim()}”.`
          : "No listings in this category yet."}
      </p>
    );
  }

  return (
    <ul
      aria-label="Marketplace listings"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 sm:gap-5"
    >
      {currentResult.items.map((item, index) => {
        const isSaved = savedItemIds.has(item.id);
        const image = item.images[0];

        return (
          <li key={item.id}>
            <article className="group overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lg">
              <div className="relative aspect-square overflow-hidden bg-muted">
                <Link
                  href={`/item/${item.id}`}
                  aria-label={`View ${item.title}`}
                  className="absolute inset-0"
                >
                  {image ? (
                    <Image
                      src={image.url}
                      alt={item.title}
                      fill
                      unoptimized
                      loading={index < 4 ? "eager" : "lazy"}
                      sizes="(min-width: 1536px) 18vw, (min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <span className="flex size-full items-center justify-center text-muted-foreground">
                      <ImageIcon aria-hidden="true" className="size-10" />
                      <span className="sr-only">No photo available</span>
                    </span>
                  )}
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={
                    isSaved
                      ? `Remove ${item.title} from saved items`
                      : `Save ${item.title}`
                  }
                  aria-pressed={isSaved}
                  onClick={() => toggleSaved(item.id)}
                  className="absolute right-3 top-3 rounded-full bg-background/95 shadow-sm hover:bg-background"
                >
                  <Heart
                    aria-hidden="true"
                    className={
                      isSaved ? "fill-rose-500 text-rose-500" : "text-foreground"
                    }
                  />
                </Button>
              </div>
              <div className="p-4 sm:p-5">
                <p className="text-lg font-bold tracking-tight text-primary">
                  {formatMarketplacePrice(item.price)}
                </p>
                <h3 className="mt-1 truncate text-base font-semibold">
                  <Link
                    href={`/item/${item.id}`}
                    className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.title}
                  </Link>
                </h3>
                <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-primary/80" />
                  <span className="truncate">{item.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0">
                    {formatMarketplaceDate(item.createdAt)}
                  </span>
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
