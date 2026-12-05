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
    <aside className="border-b bg-background md:sticky md:top-16 md:h-[calc(100vh-4rem)] md:w-80 md:flex-none md:overflow-y-auto md:border-b-0 md:border-r">
      <div className="px-3 py-3 md:p-5">
        <h2 className="mb-4 hidden text-xl font-bold tracking-tight md:block">
          Marketplace
        </h2>
        <nav aria-label="Marketplace categories">
          <ul className="flex gap-2 overflow-x-auto md:flex-col md:gap-1">
            {marketplaceCategories.map(({ id, label, Icon }) => {
              const isSelected = id === selectedCategoryId;

              return (
                <li key={id}>
                  <Link
                    href={id === "all" ? "/" : `/?category=${id}`}
                    aria-current={isSelected ? "page" : undefined}
                    className={`inline-flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors md:w-full ${
                      isSelected
                        ? "bg-primary/10 text-primary"
                        : "text-foreground hover:bg-muted"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-5 shrink-0" />
                    <span className="whitespace-nowrap">{label}</span>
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
