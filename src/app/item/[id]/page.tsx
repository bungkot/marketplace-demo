import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import { marketplaceCategories } from "@/components/layout/sidebar";
import {
  formatMarketplacePrice,
  getMarketplaceItemById,
  getMarketplaceItems,
  sampleMarketplaceSeller,
} from "@/components/marketplace/items";
import { MessageSellerForm } from "@/components/marketplace/message-seller-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ItemPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return getMarketplaceItems("all").map(({ id }) => ({ id }));
}

export default async function ItemPage({ params }: ItemPageProps) {
  const { id } = await params;
  const item = getMarketplaceItemById(id);

  if (!item) {
    notFound();
  }

  const category = marketplaceCategories.find(
    ({ id: categoryId }) => categoryId === item.categoryId,
  );
  const categoryHref = category
    ? `/category/${category.id}`
    : "/";

  return (
    <main id="main-content" className="flex-1 bg-muted/30" tabIndex={-1}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
        <Link
          href={categoryHref}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "-ml-3 no-underline",
          )}
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          Back to {category?.label ?? "Marketplace"}
        </Link>

        <article className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:items-start">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
            <Image
              src={item.image}
              alt={item.imageAlt}
              fill
              priority
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover"
            />
          </div>

          <div>
            <p className="text-xl font-bold tracking-tight">
              {formatMarketplacePrice(item.price)}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {item.title}
            </h1>
            <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin aria-hidden="true" className="size-4 shrink-0" />
              <span>{item.location}</span>
              <span aria-hidden="true">·</span>
              <span>{item.listedAt}</span>
            </p>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle role="heading" aria-level={2}>
                  About this item
                </CardTitle>
                <CardDescription>Details from the seller</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6">{item.description}</p>
                <dl className="mt-5 grid gap-4 border-t pt-4 text-sm">
                  <div>
                    <dt className="font-medium">Category</dt>
                    <dd className="mt-1 text-muted-foreground">
                      {category ? (
                        <Link
                          href={categoryHref}
                          className="underline underline-offset-4 hover:text-primary"
                        >
                          {category.label}
                        </Link>
                      ) : (
                        "Marketplace"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Listed</dt>
                    <dd className="mt-1 text-muted-foreground">
                      {item.listedAt}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle role="heading" aria-level={2}>
                  Seller information
                </CardTitle>
                <CardDescription>Sample profile for this demo</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="font-semibold">{sampleMarketplaceSeller.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Member since {sampleMarketplaceSeller.memberSince}
                </p>
                <p className="mt-3 text-sm text-muted-foreground">
                  {sampleMarketplaceSeller.responseTime}
                </p>
              </CardContent>
            </Card>

            <div className="mt-4">
              <MessageSellerForm seller={sampleMarketplaceSeller} />
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
