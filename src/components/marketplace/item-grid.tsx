"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatMarketplacePrice,
  getMarketplaceItems,
} from "@/components/marketplace/items";

type ItemGridProps = {
  categoryId: string;
};

export function ItemGrid({ categoryId }: ItemGridProps) {
  const [savedItemIds, setSavedItemIds] = useState<Set<string>>(
    () => new Set(),
  );
  const items = getMarketplaceItems(categoryId);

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

  if (items.length === 0) {
    return (
      <p
        role="status"
        className="rounded-xl border bg-card px-5 py-8 text-sm text-muted-foreground"
      >
        No sample listings in this category yet.
      </p>
    );
  }

  return (
    <ul
      aria-label="Marketplace listings"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
    >
      {items.map((item, index) => {
        const isSaved = savedItemIds.has(item.id);

        return (
          <li key={item.id}>
            <article className="group overflow-hidden rounded-xl border bg-card transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <Link
                  href={`/item/${item.id}`}
                  aria-label={`View ${item.title}`}
                  className="absolute inset-0"
                >
                  <Image
                    src={item.image}
                    alt={item.imageAlt}
                    fill
                    loading={index < 4 ? "eager" : "lazy"}
                    sizes="(min-width: 1536px) 18vw, (min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw"
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                  />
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
              <div className="p-3">
                <p className="text-base font-bold tracking-tight">
                  {formatMarketplacePrice(item.price)}
                </p>
                <h3 className="mt-1 truncate text-sm font-medium">
                  <Link
                    href={`/item/${item.id}`}
                    className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.title}
                  </Link>
                </h3>
                <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="truncate">{item.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0">{item.listedAt}</span>
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
