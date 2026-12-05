"use client";

import Image from "next/image";
import { useState } from "react";
import { Heart, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

type MarketplaceItem = {
  id: string;
  title: string;
  price: number;
  location: string;
  listedAt: string;
  categoryId: string;
  image: string;
  imageAlt: string;
};

const mockItems: MarketplaceItem[] = [
  {
    id: "film-camera",
    title: "Vintage film camera",
    price: 120,
    location: "Brooklyn, NY",
    listedAt: "2 hours ago",
    categoryId: "electronics",
    image:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Vintage camera on a neutral background",
  },
  {
    id: "lounge-chair",
    title: "Mid-century lounge chair",
    price: 240,
    location: "Queens, NY",
    listedAt: "1 day ago",
    categoryId: "home-goods",
    image:
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Comfortable modern chair in a living room",
  },
  {
    id: "city-bicycle",
    title: "City commuter bicycle",
    price: 180,
    location: "Brooklyn, NY",
    listedAt: "4 hours ago",
    categoryId: "vehicles",
    image:
      "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Bicycle ready for a city ride",
  },
  {
    id: "canvas-sneakers",
    title: "Classic canvas sneakers",
    price: 35,
    location: "Jersey City, NJ",
    listedAt: "5 hours ago",
    categoryId: "apparel",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Bright red sneaker",
  },
  {
    id: "monstera-plant",
    title: "Monstera deliciosa",
    price: 25,
    location: "Brooklyn, NY",
    listedAt: "3 hours ago",
    categoryId: "garden",
    image:
      "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Potted green plant",
  },
  {
    id: "acoustic-guitar",
    title: "Acoustic guitar",
    price: 150,
    location: "Queens, NY",
    listedAt: "1 day ago",
    categoryId: "musical-instruments",
    image:
      "https://images.unsplash.com/photo-1525201548942-d8732f6617a0?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Acoustic guitar leaning against a wall",
  },
  {
    id: "table-lamp",
    title: "Ceramic table lamp",
    price: 40,
    location: "Brooklyn, NY",
    listedAt: "6 hours ago",
    categoryId: "home-goods",
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Warm table lamp on a side table",
  },
  {
    id: "classic-watch",
    title: "Minimal stainless steel watch",
    price: 80,
    location: "Hoboken, NJ",
    listedAt: "2 days ago",
    categoryId: "apparel",
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Minimal watch with a white face",
  },
  {
    id: "espresso-maker",
    title: "Compact espresso maker",
    price: 90,
    location: "Jersey City, NJ",
    listedAt: "1 day ago",
    categoryId: "electronics",
    image:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Fresh coffee on a table",
  },
  {
    id: "bookshelf",
    title: "Solid wood bookshelf",
    price: 65,
    location: "Queens, NY",
    listedAt: "3 days ago",
    categoryId: "home-goods",
    image:
      "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Books arranged on a tall bookshelf",
  },
  {
    id: "skateboard",
    title: "Classic street skateboard",
    price: 45,
    location: "Brooklyn, NY",
    listedAt: "12 hours ago",
    categoryId: "toys-games",
    image:
      "https://images.unsplash.com/photo-1520045892732-304bc3ac5d8e?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Skateboard on a city street",
  },
  {
    id: "rental-studio",
    title: "Sunny studio apartment",
    price: 1850,
    location: "Brooklyn, NY",
    listedAt: "1 day ago",
    categoryId: "property-rentals",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Bright, furnished apartment interior",
  },
  {
    id: "coffee-table",
    title: "Round oak coffee table",
    price: 110,
    location: "Queens, NY",
    listedAt: "5 hours ago",
    categoryId: "home-goods",
    image:
      "https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Wooden coffee table in a living room",
  },
  {
    id: "free-writing-desk",
    title: "Writing desk - free pickup",
    price: 0,
    location: "Brooklyn, NY",
    listedAt: "30 minutes ago",
    categoryId: "free-stuff",
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Simple desk in a bright home office",
  },
  {
    id: "headphones",
    title: "Wireless over-ear headphones",
    price: 55,
    location: "Hoboken, NJ",
    listedAt: "8 hours ago",
    categoryId: "entertainment",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Over-ear headphones",
  },
];

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

type ItemGridProps = {
  categoryId: string;
};

export function ItemGrid({ categoryId }: ItemGridProps) {
  const [savedItemIds, setSavedItemIds] = useState<Set<string>>(
    () => new Set(),
  );
  const items =
    categoryId === "all"
      ? mockItems
      : mockItems.filter((item) => item.categoryId === categoryId);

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
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  loading={index < 4 ? "eager" : "lazy"}
                  sizes="(min-width: 1536px) 18vw, (min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw"
                  className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                />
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
                  {item.price === 0 ? "Free" : priceFormatter.format(item.price)}
                </p>
                <h3 className="mt-1 truncate text-sm font-medium">
                  {item.title}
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
