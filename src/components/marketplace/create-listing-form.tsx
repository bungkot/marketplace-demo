"use client";

import { useState, type FormEvent } from "react";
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
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { marketplaceCategories } from "@/components/layout/sidebar";
import {
  formatMarketplacePrice,
  type MarketplaceItem,
} from "@/components/marketplace/items";
import type { ListingType } from "@/components/marketplace/listing-types";

type CreateListingFormProps = {
  listingType: ListingType;
};

type ListingPreview = Pick<
  MarketplaceItem,
  "title" | "price" | "location" | "categoryId"
>;

const categories = marketplaceCategories.filter(({ id }) => id !== "all");

export function CreateListingForm({
  listingType,
}: CreateListingFormProps) {
  const [categoryId, setCategoryId] = useState(
    listingType.defaultCategoryId ?? "",
  );
  const [categoryError, setCategoryError] = useState(false);
  const [preview, setPreview] = useState<ListingPreview | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!categoryId) {
      setCategoryError(true);
      setPreview(null);
      return;
    }

    const formData = new FormData(event.currentTarget);
    const title = formData.get("title")?.toString() ?? "";
    const price = Number(formData.get("price"));
    const location = formData.get("location")?.toString() ?? "";

    setCategoryError(false);
    setPreview({ title, price, location, categoryId });
  }

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>Listing details</CardTitle>
        <CardDescription>
          Add accurate details so local buyers can find your listing.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor="listing-title">Title</FieldLabel>
              <Input
                id="listing-title"
                name="title"
                placeholder="What are you selling?"
                autoComplete="off"
                maxLength={80}
                required
              />
            </Field>

            <Field data-invalid={categoryError ? "true" : undefined}>
              <FieldLabel htmlFor="listing-category">Category</FieldLabel>
              <Select
                value={categoryId}
                onValueChange={(value) => {
                  setCategoryId(value ?? "");
                  setCategoryError(false);
                  setPreview(null);
                }}
              >
                <SelectTrigger
                  id="listing-category"
                  aria-invalid={categoryError}
                  aria-describedby={
                    categoryError ? "listing-category-error" : undefined
                  }
                  className="w-full rounded-md border border-input px-3"
                >
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {categories.map(({ id, label }) => (
                      <SelectItem key={id} value={id}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {categoryError ? (
                <FieldError id="listing-category-error">
                  Choose a category to preview this listing.
                </FieldError>
              ) : (
                <FieldDescription>
                  Select the category that best fits your listing.
                </FieldDescription>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="listing-price">Price (USD)</FieldLabel>
              <Input
                id="listing-price"
                name="price"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="listing-location">Location</FieldLabel>
              <Input
                id="listing-location"
                name="location"
                autoComplete="address-level2"
                placeholder="City, State"
                maxLength={100}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="listing-description">Description</FieldLabel>
              <Textarea
                id="listing-description"
                name="description"
                placeholder="Share more details about your listing."
                maxLength={2000}
                required
              />
              <FieldDescription>
                Describe the condition and any details buyers should know.
              </FieldDescription>
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-6 flex-col items-stretch gap-3 border-t pt-6">
          <Button type="submit">Preview listing</Button>
          {preview ? (
            <p role="status" className="text-sm text-muted-foreground">
              Preview ready: {preview.title} —{" "}
              {formatMarketplacePrice(preview.price)} in {preview.location}.
              This demo does not save listings.
            </p>
          ) : null}
        </CardFooter>
      </form>
    </Card>
  );
}
