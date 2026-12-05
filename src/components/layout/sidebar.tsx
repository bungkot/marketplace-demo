"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Armchair,
  Car,
  Flower2,
  Gamepad2,
  Gift,
  Home,
  LayoutGrid,
  Menu,
  Music,
  PawPrint,
  Shirt,
  Smartphone,
  Tv,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { Dialog } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { marketplaceCategories as categoryData } from "@/lib/marketplace-categories";

const categoryIcons: Record<string, LucideIcon> = {
  all: LayoutGrid,
  vehicles: Car,
  "property-rentals": Home,
  apparel: Shirt,
  electronics: Smartphone,
  entertainment: Tv,
  "free-stuff": Gift,
  garden: Flower2,
  "home-goods": Armchair,
  "home-improvement": Wrench,
  "musical-instruments": Music,
  "pet-supplies": PawPrint,
  "toys-games": Gamepad2,
};

export const marketplaceCategories = categoryData.map((category) => ({
  ...category,
  Icon: categoryIcons[category.id],
}));

type SidebarProps = {
  selectedCategoryId: string;
};

export function Sidebar({ selectedCategoryId }: SidebarProps) {
  return (
    <aside className="hidden border-r border-border/70 bg-card/80 lg:sticky lg:top-[76px] lg:block lg:h-[calc(100vh-4.75rem)] lg:w-64 lg:flex-none lg:overflow-y-auto">
      <div className="px-5 py-7">
        <div className="mb-5">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Explore
          </p>
          <h2 className="mt-2 text-xl font-bold tracking-tight">
            Categories
          </h2>
        </div>
        <nav aria-label="Marketplace categories">
          <CategoryLinks selectedCategoryId={selectedCategoryId} />
        </nav>
      </div>
    </aside>
  );
}

export function CategoryDrawer({ selectedCategoryId }: SidebarProps) {
  const [open, setOpen] = useState(false);
  const selectedCategory =
    marketplaceCategories.find(({ id }) => id === selectedCategoryId) ??
    marketplaceCategories[0];

  return (
    <div className="border-b border-border/70 bg-background px-4 py-3 lg:hidden">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          render={
            <Button
              variant="outline"
              size="sm"
              aria-label="Open marketplace categories"
              className="rounded-xl"
            />
          }
        >
          <Menu aria-hidden="true" data-icon="inline-start" />
          <span>Categories</span>
          <span className="max-w-40 truncate border-l border-border pl-2 text-muted-foreground">
            {selectedCategory.label}
          </span>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 bg-black/40 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0" />
          <Dialog.Popup className="fixed inset-y-0 left-0 flex h-dvh w-[min(20rem,85vw)] flex-col border-r border-border bg-background shadow-xl outline-none transition-transform duration-200 data-starting-style:-translate-x-full data-ending-style:-translate-x-full">
            <div className="flex items-start justify-between gap-4 border-b border-border/70 px-5 py-5">
              <div>
                <Dialog.Title className="text-lg font-bold tracking-tight">
                  Marketplace categories
                </Dialog.Title>
                <Dialog.Description className="sr-only">
                  Choose a category to browse marketplace listings.
                </Dialog.Description>
              </div>
              <Dialog.Close
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close categories"
                  />
                }
              >
                <X aria-hidden="true" />
              </Dialog.Close>
            </div>
            <nav
              aria-label="Marketplace categories"
              className="flex-1 overflow-y-auto p-3"
            >
              <CategoryLinks
                selectedCategoryId={selectedCategoryId}
                onNavigate={() => setOpen(false)}
              />
            </nav>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function CategoryLinks({
  selectedCategoryId,
  onNavigate,
}: SidebarProps & { onNavigate?: () => void }) {
  return (
    <ul className="flex flex-col gap-1">
      {marketplaceCategories.map(({ id, label, Icon }) => {
        const isSelected = id === selectedCategoryId;

        return (
          <li key={id}>
            <Link
              href={id === "all" ? "/" : `/category/${id}`}
              aria-current={isSelected ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "inline-flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                isSelected
                  ? "bg-primary/10 text-primary"
                  : "text-foreground hover:bg-muted",
              )}
            >
              <Icon aria-hidden="true" className="size-[18px] shrink-0" />
              <span>{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
