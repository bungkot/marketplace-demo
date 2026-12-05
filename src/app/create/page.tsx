import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CarFront,
  Package,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  listingTypes,
  type ListingTypeId,
} from "@/components/marketplace/listing-types";

const listingTypeIcons: Record<ListingTypeId, LucideIcon> = {
  item: Package,
  vehicle: CarFront,
  property: Building2,
};

export default function CreateListingPage() {
  return (
    <main id="main-content" className="flex-1 bg-background" tabIndex={-1}>
      <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-8 sm:py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <span aria-hidden="true">←</span>
          Back to Marketplace
        </Link>
        <div className="mt-7 grid items-start gap-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-12">
          <aside className="rounded-3xl bg-secondary p-6 sm:p-7">
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
              Sell on Marketplace
            </p>
            <h2 className="mt-3 text-xl font-bold tracking-tight">
              Create a listing
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Reach local buyers with a clear, helpful listing.
            </p>
            <ol aria-label="Listing setup progress" className="mt-7 flex flex-col gap-4">
              <li className="flex items-center gap-3 text-sm font-semibold text-foreground">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
                  1
                </span>
                Choose a listing type
              </li>
              <li className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-xs">
                  2
                </span>
                Add listing details
              </li>
            </ol>
          </aside>

          <section aria-labelledby="listing-type-heading" className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
              Share something with your community
            </p>
            <h1
              id="listing-type-heading"
              className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
            >
              What would you like to list?
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Choose a listing type to start. You can preview your details before
              publishing them to the marketplace.
            </p>

            <ul className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {listingTypes.map((listingType) => {
                const Icon = listingTypeIcons[listingType.id];

                return (
                  <li key={listingType.id}>
                    <Card className="h-full transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lg">
                      <CardHeader>
                        <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                          <Icon aria-hidden="true" className="size-5" />
                        </span>
                        <CardTitle className="mt-2">
                          {listingType.label}
                        </CardTitle>
                        <CardDescription>
                          {listingType.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">
                          Add the details buyers need to know.
                        </p>
                      </CardContent>
                      <CardFooter className="mt-auto">
                        <Link
                          href={`/create/item?type=${listingType.id}`}
                          aria-label={`Create ${listingType.label.toLowerCase()} listing`}
                          className={cn(
                            buttonVariants(),
                            "w-full justify-between",
                          )}
                        >
                          Continue
                          <ArrowRight aria-hidden="true" data-icon="inline-end" />
                        </Link>
                      </CardFooter>
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
