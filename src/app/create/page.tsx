import Link from "next/link";
import { Building2, CarFront, Package, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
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
    <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
        <Link
          href="/"
          className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Back to Marketplace
        </Link>
        <div className="mt-6">
          <p className="text-sm font-semibold text-primary">
            Share something with your community
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            What would you like to list?
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Choose a listing type to start. You can preview your details before
            publishing them to the marketplace.
          </p>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listingTypes.map((listingType) => {
            const Icon = listingTypeIcons[listingType.id];

            return (
              <li key={listingType.id}>
                <Card className="h-full">
                  <CardHeader>
                    <span className="grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <CardTitle>{listingType.label}</CardTitle>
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
                    <Button
                      render={
                        <Link
                          href={`/create/item?type=${listingType.id}`}
                          aria-label={`Create ${listingType.label.toLowerCase()} listing`}
                        />
                      }
                      variant="outline"
                      className="w-full"
                    >
                      Continue
                    </Button>
                  </CardFooter>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
