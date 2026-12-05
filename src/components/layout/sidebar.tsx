import Link from "next/link";
import {
  Armchair,
  Car,
  Flower2,
  Gamepad2,
  Gift,
  Home,
  LayoutGrid,
  Music,
  PawPrint,
  Shirt,
  Smartphone,
  Tv,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const marketplaceCategories: {
  id: string;
  label: string;
  Icon: LucideIcon;
}[] = [
  { id: "all", label: "Browse all", Icon: LayoutGrid },
  { id: "vehicles", label: "Vehicles", Icon: Car },
  { id: "property-rentals", label: "Property rentals", Icon: Home },
  { id: "apparel", label: "Apparel", Icon: Shirt },
  { id: "electronics", label: "Electronics", Icon: Smartphone },
  { id: "entertainment", label: "Entertainment", Icon: Tv },
  { id: "free-stuff", label: "Free stuff", Icon: Gift },
  { id: "garden", label: "Garden & outdoor", Icon: Flower2 },
  { id: "home-goods", label: "Home goods", Icon: Armchair },
  { id: "home-improvement", label: "Home improvement", Icon: Wrench },
  { id: "musical-instruments", label: "Musical instruments", Icon: Music },
  { id: "pet-supplies", label: "Pet supplies", Icon: PawPrint },
  { id: "toys-games", label: "Toys & games", Icon: Gamepad2 },
];

type SidebarProps = {
  selectedCategoryId: string;
};

export function Sidebar({ selectedCategoryId }: SidebarProps) {
  return (
    <aside className="border-b border-border/70 bg-card/80 md:sticky md:top-[76px] md:h-[calc(100vh-4.75rem)] md:w-64 md:flex-none md:overflow-y-auto md:border-b-0 md:border-r">
      <div className="px-3 py-3 md:px-5 md:py-7">
        <div className="mb-5 hidden md:block">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Explore
          </p>
          <h2 className="mt-2 text-xl font-bold tracking-tight">
            Categories
          </h2>
        </div>
        <nav aria-label="Marketplace categories">
          <ul className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:gap-1 md:overflow-visible md:pb-0">
            {marketplaceCategories.map(({ id, label, Icon }) => {
              const isSelected = id === selectedCategoryId;

              return (
                <li key={id}>
                  <Link
                    href={id === "all" ? "/" : `/category/${id}`}
                    aria-current={isSelected ? "page" : undefined}
                    className={cn(
                      "inline-flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium whitespace-nowrap transition-colors md:w-full",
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
        </nav>
      </div>
    </aside>
  );
}
