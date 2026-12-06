import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CarFront,
  CopyPlus,
  List,
  MessageSquareText,
  Package,
  Store,
  Tag,
  X,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  listingTypes,
  type ListingTypeId,
} from "@/components/marketplace/listing-types";
import { MessageInbox } from "@/components/marketplace/message-inbox";

const listingTypeIcons: Record<ListingTypeId, LucideIcon> = {
  item: Package,
  vehicle: CarFront,
  property: Building2,
};

type ListingTypeCardOption =
  | {
      kind: "listing";
      listingType: (typeof listingTypes)[number];
    }
  | {
      kind: "coming-soon";
      id: "multiple";
      label: string;
      description: string;
      icon: LucideIcon;
    };

const listingTypeOptions: ListingTypeCardOption[] = [
  { kind: "listing", listingType: listingTypes[0] },
  {
    kind: "coming-soon",
    id: "multiple",
    label: "Create multiple listings",
    description: "Available soon",
    icon: CopyPlus,
  },
  ...listingTypes
    .slice(1)
    .map((listingType) => ({ kind: "listing" as const, listingType })),
];

export default function CreateListingPage() {
  return (
    <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
      <div className="mx-auto max-w-screen-2xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
          <aside className="order-2 flex w-full flex-col gap-6 rounded-3xl bg-card p-5 shadow-sm lg:order-1 lg:min-h-[calc(100vh-8rem)] lg:w-[288px] lg:shrink-0">
            <div className="flex items-center gap-2">
              <Link
                href="/"
                aria-label="Close listing creation"
                title="Back to Marketplace"
                className={cn(
                  buttonVariants({ variant: "outline", size: "icon-sm" }),
                  "rounded-full",
                )}
              >
                <X aria-hidden="true" />
              </Link>
              <Link
                href="/"
                aria-label="Marketplace home"
                className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground"
              >
                <Store aria-hidden="true" className="size-5" />
              </Link>
            </div>

            <div>
              <p className="text-xl font-bold tracking-tight">
                Create new listing
              </p>
              <nav aria-label="Listing tools" className="mt-5 grid gap-1">
                <Link
                  href="/create"
                  aria-current="page"
                  className="flex min-h-10 items-center gap-3 rounded-xl bg-muted px-3 text-sm font-medium text-foreground"
                >
                  <Tag aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">Choose listing type</span>
                </Link>
                <span
                  aria-disabled="true"
                  title="Your listings will be available soon."
                  className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground"
                >
                  <List aria-hidden="true" className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">Your listings</span>
                  <span className="text-[10px] font-medium uppercase tracking-wide">
                    Soon
                  </span>
                </span>
                <a
                  href="#buyer-messages-heading"
                  className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <MessageSquareText
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span className="truncate">Messages</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="ml-auto size-3.5"
                  />
                </a>
              </nav>
            </div>

            <MessageInbox />
          </aside>

          <section
            aria-labelledby="listing-type-heading"
            className="order-1 flex min-h-[calc(100vh-9rem)] min-w-0 flex-1 items-center py-8 lg:order-2 lg:py-0"
          >
            <div className="w-full">
              <h1
                id="listing-type-heading"
                className="text-2xl font-bold tracking-tight sm:text-3xl"
              >
                Choose listing type
              </h1>

              <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {listingTypeOptions.map((option) => {
                  const key =
                    option.kind === "listing"
                      ? option.listingType.id
                      : option.id;
                  const Icon =
                    option.kind === "listing"
                      ? listingTypeIcons[option.listingType.id]
                      : option.icon;
                  const label =
                    option.kind === "listing"
                      ? option.listingType.id === "vehicle"
                        ? "Vehicle for sale"
                        : option.listingType.id === "property"
                          ? "Home for rent"
                          : option.listingType.label
                      : option.label;

                  return (
                    <li key={key} className="min-w-0">
                      {option.kind === "coming-soon" ? (
                        <Card
                          aria-disabled="true"
                          className="h-full min-h-40 justify-center border-transparent bg-card p-3 text-center shadow-sm sm:p-4"
                        >
                          <CardHeader className="items-center gap-3 px-0 py-0">
                            <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                              <Icon aria-hidden="true" className="size-5" />
                            </span>
                            <CardTitle className="text-sm leading-5">
                              {option.label}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="px-0 pb-0">
                            <CardDescription className="text-xs">
                              Coming soon
                            </CardDescription>
                          </CardContent>
                        </Card>
                      ) : (
                        <Link
                          href={`/create/item?type=${option.listingType.id}`}
                          aria-label={`Create ${label.toLowerCase()} listing`}
                          className="group block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          <Card className="h-full min-h-40 justify-center border-transparent bg-card p-3 text-center shadow-sm transition-all group-hover:-translate-y-0.5 group-hover:border-primary/20 group-hover:shadow-md sm:p-4">
                            <CardHeader className="items-center gap-3 px-0 py-0">
                              <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                                <Icon
                                  aria-hidden="true"
                                  className="size-5"
                                />
                              </span>
                              <CardTitle className="text-sm leading-5">
                                {label}
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="px-0 pb-0">
                              <CardDescription className="text-xs leading-5">
                                {option.listingType.description}
                              </CardDescription>
                            </CardContent>
                          </Card>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
