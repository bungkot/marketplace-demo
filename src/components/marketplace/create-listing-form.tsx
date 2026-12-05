"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, MapPin, X } from "lucide-react";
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
import { marketplaceCategories } from "@/lib/marketplace-categories";
import { formatMarketplacePrice } from "@/components/marketplace/items";
import { cn } from "@/lib/utils";
import {
  MAX_LISTING_PHOTOS,
  validateListingPhotos,
} from "@/components/marketplace/listing-form-utils";
import type { ListingType } from "@/components/marketplace/listing-types";
import {
  ApiRequestError,
  getApiErrorMessage,
  requestApi,
} from "@/lib/api/client";
import type { ListingApiItem } from "@/lib/api/listing-response";

type CreateListingFormProps = {
  listingType: ListingType;
};

type ListingPhoto = {
  file: File;
  previewUrl: string;
};

const categories = marketplaceCategories.filter(({ id }) => id !== "all");

export function CreateListingForm({
  listingType,
}: CreateListingFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState(
    listingType.defaultCategoryId ?? "",
  );
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<ListingPhoto[]>([]);
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [requiresAuthentication, setRequiresAuthentication] = useState(false);
  const [createdListingId, setCreatedListingId] = useState<string | null>(null);
  const photoUrls = useRef(new Set<string>());

  useEffect(
    () => () => {
      photoUrls.current.forEach((url) => URL.revokeObjectURL(url));
      photoUrls.current.clear();
    },
    [],
  );

  const titleInvalid = hasSubmitted && !title.trim();
  const categoryInvalid = hasSubmitted && !categoryId;
  const parsedPrice = price === "" ? null : Number(price);
  const priceInvalid =
    hasSubmitted &&
    (parsedPrice === null ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0);
  const locationInvalid = hasSubmitted && !location.trim();
  const descriptionInvalid = hasSubmitted && !description.trim();
  const selectedCategory = categories.find(({ id }) => id === categoryId);

  function addPhotos(files: FileList | File[]) {
    const result = validateListingPhotos(Array.from(files), photos.length);
    const additions = result.accepted.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      photoUrls.current.add(previewUrl);
      return { file, previewUrl };
    });

    if (additions.length > 0) {
      setPhotos((currentPhotos) => [...currentPhotos, ...additions]);
    }

    setPhotoErrors(result.errors);
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.currentTarget.files) {
      addPhotos(event.currentTarget.files);
    }

    event.currentTarget.value = "";
  }

  function handlePhotoDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    addPhotos(event.dataTransfer.files);
  }

  function removePhoto(previewUrl: string) {
    URL.revokeObjectURL(previewUrl);
    photoUrls.current.delete(previewUrl);
    setPhotos((currentPhotos) =>
      currentPhotos.filter((photo) => photo.previewUrl !== previewUrl),
    );
    setPhotoErrors([]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasSubmitted(true);
    setSubmissionError(null);
    setRequiresAuthentication(false);

    if (
      !categoryId ||
      !title.trim() ||
      !location.trim() ||
      !description.trim() ||
      !event.currentTarget.checkValidity()
    ) {
      return;
    }

    if (
      parsedPrice === null ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      createdListingId
    ) {
      return;
    }

    setIsSubmitting(true);
    let savedListingId: string | null = null;
    let uploadedPhotoCount = 0;

    try {
      const result = await requestApi<{ data: ListingApiItem }>(
        "/api/listings",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title,
            categoryId,
            price: parsedPrice,
            location,
            description,
            status: "active",
          }),
        },
      );
      savedListingId = result.data.id;
      setCreatedListingId(savedListingId);

      for (const photo of photos) {
        const formData = new FormData();
        formData.set("listingId", savedListingId);
        formData.set("file", photo.file);
        await requestApi<{ data: { id: string } }>("/api/upload", {
          method: "POST",
          body: formData,
        });
        uploadedPhotoCount += 1;
      }

      router.push(`/item/${encodeURIComponent(savedListingId)}`);
    } catch (requestError) {
      setRequiresAuthentication(
        requestError instanceof ApiRequestError && requestError.status === 401,
      );
      setSubmissionError(
        savedListingId
          ? `The listing was created, but ${uploadedPhotoCount} of ${photos.length} photos uploaded. ${getApiErrorMessage(requestError)}`
          : getApiErrorMessage(requestError),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const formattedPrice =
    parsedPrice !== null &&
    Number.isFinite(parsedPrice) &&
    parsedPrice >= 0
      ? formatMarketplacePrice(parsedPrice)
      : "Add a price";

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(19rem,0.82fr)_minmax(0,1.3fr)] lg:gap-8">
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Listing details</CardTitle>
          <CardDescription>
            Add clear photos and accurate details to help local buyers. An
            authenticated account is required to publish a listing.
          </CardDescription>
        </CardHeader>
        <form noValidate onSubmit={handleSubmit}>
          <CardContent>
            <FieldGroup className="gap-5">
              <Field>
                <FieldLabel htmlFor="listing-photos">
                  Photos{" "}
                  <span className="font-normal normal-case text-muted-foreground">
                    (up to {MAX_LISTING_PHOTOS})
                  </span>
                </FieldLabel>
                <label
                  htmlFor="listing-photos"
                  onDragEnter={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDragLeave={(event) => {
                    const relatedTarget = event.relatedTarget;
                    if (
                      !(relatedTarget instanceof Node) ||
                      !event.currentTarget.contains(relatedTarget)
                    ) {
                      setIsDragging(false);
                    }
                  }}
                  onDrop={handlePhotoDrop}
                  className={cn(
                    "flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-7 text-center transition-colors focus-within:ring-2 focus-within:ring-ring/40",
                    isDragging
                      ? "border-primary bg-primary/5"
                      : "border-border bg-muted/40 hover:border-primary/50 hover:bg-primary/5",
                  )}
                >
                  <ImagePlus
                    aria-hidden="true"
                    className="size-8 text-primary"
                  />
                  <span className="text-sm font-semibold text-foreground">
                    Drop photos here or browse
                  </span>
                  <span className="text-xs leading-5 text-muted-foreground">
                    JPEG, PNG, GIF, WebP or AVIF · 5 MB max per photo
                  </span>
                  <input
                    id="listing-photos"
                    name="photos"
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={handlePhotoChange}
                  />
                </label>
                {photos.length > 0 ? (
                  <ul
                    aria-label="Selected photos"
                    className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5"
                  >
                    {photos.map((photo, index) => (
                      <li
                        key={photo.previewUrl}
                        className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
                      >
                        <Image
                          src={photo.previewUrl}
                          alt={photo.file.name}
                          fill
                          unoptimized
                          sizes="96px"
                          className="object-cover"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon-sm"
                          aria-label={`Remove photo ${index + 1}`}
                          onClick={() => removePhoto(photo.previewUrl)}
                          className="absolute right-1 top-1 rounded-full"
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="sr-only" aria-live="polite">
                  {photos.length} of {MAX_LISTING_PHOTOS} photos selected.
                </p>
                {photoErrors.length > 0 ? (
                  <FieldError>
                    <ul className="flex flex-col gap-1">
                      {photoErrors.map((error) => (
                        <li key={error}>{error}</li>
                      ))}
                    </ul>
                  </FieldError>
                ) : null}
              </Field>

              <Field data-invalid={titleInvalid ? "true" : undefined}>
                <FieldLabel htmlFor="listing-title">Title</FieldLabel>
                <Input
                  id="listing-title"
                  name="title"
                  placeholder="What are you selling?"
                  autoComplete="off"
                  maxLength={80}
                  required
                  value={title}
                  aria-invalid={titleInvalid}
                  onChange={(event) => setTitle(event.currentTarget.value)}
                />
                {titleInvalid ? (
                  <FieldError>Enter a title for your listing.</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={categoryInvalid ? "true" : undefined}>
                <FieldLabel htmlFor="listing-category">Category</FieldLabel>
                <Select
                  value={categoryId}
                  onValueChange={(value) => setCategoryId(value ?? "")}
                >
                  <SelectTrigger
                    id="listing-category"
                    aria-invalid={categoryInvalid}
                    aria-describedby={
                      categoryInvalid ? "listing-category-error" : undefined
                    }
                    className="w-full"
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
                {categoryInvalid ? (
                  <FieldError id="listing-category-error">
                    Choose a category for your listing.
                  </FieldError>
                ) : (
                  <FieldDescription>
                    Select the category that best fits your listing.
                  </FieldDescription>
                )}
              </Field>

              <Field data-invalid={priceInvalid ? "true" : undefined}>
                <FieldLabel htmlFor="listing-price">Price (USD)</FieldLabel>
                <Input
                  id="listing-price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0"
                  required
                  value={price}
                  aria-invalid={priceInvalid}
                  onChange={(event) => setPrice(event.currentTarget.value)}
                />
                {priceInvalid ? (
                  <FieldError>Enter a price of zero or more.</FieldError>
                ) : (
                  <FieldDescription>
                    Preview price: {formattedPrice}
                  </FieldDescription>
                )}
              </Field>

              <Field data-invalid={locationInvalid ? "true" : undefined}>
                <FieldLabel htmlFor="listing-location">Location</FieldLabel>
                <Input
                  id="listing-location"
                  name="location"
                  autoComplete="address-level2"
                  placeholder="City, State"
                  maxLength={100}
                  required
                  value={location}
                  aria-invalid={locationInvalid}
                  onChange={(event) => setLocation(event.currentTarget.value)}
                />
                {locationInvalid ? (
                  <FieldError>Enter your listing location.</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={descriptionInvalid ? "true" : undefined}>
                <FieldLabel htmlFor="listing-description">
                  Description
                </FieldLabel>
                <Textarea
                  id="listing-description"
                  name="description"
                  placeholder="Share more details about your listing."
                  maxLength={2000}
                  required
                  value={description}
                  aria-invalid={descriptionInvalid}
                  onChange={(event) =>
                    setDescription(event.currentTarget.value)
                  }
                />
                {descriptionInvalid ? (
                  <FieldError>Add a short description.</FieldError>
                ) : (
                  <FieldDescription>
                    Describe the condition and details buyers should know.
                  </FieldDescription>
                )}
              </Field>

            </FieldGroup>
          </CardContent>
          <CardFooter className="mt-6 flex-col items-stretch gap-3 border-t border-border/70 pt-6">
            <Button
              type="submit"
              disabled={isSubmitting || createdListingId !== null}
              className="h-12 w-full"
            >
              {isSubmitting ? "Publishing listing…" : "Publish listing"}
            </Button>
            {submissionError ? (
              <p role="alert" className="text-sm text-destructive">
                {submissionError}
                {requiresAuthentication ? (
                  <>
                    {" "}
                    <Link
                      href={`/auth?next=${encodeURIComponent("/create/item")}`}
                      className="font-medium underline underline-offset-4"
                    >
                      Sign in to publish your listing
                    </Link>
                    .
                  </>
                ) : null}
                {createdListingId ? (
                  <>
                    {" "}
                    <Link
                      href={`/item/${encodeURIComponent(createdListingId)}`}
                      className="font-medium underline underline-offset-4"
                    >
                      View the listing
                    </Link>
                    .
                  </>
                ) : null}
              </p>
            ) : null}
            {createdListingId && !submissionError ? (
              <p role="status" className="text-sm text-muted-foreground">
                Listing created. Opening its detail page…
              </p>
            ) : null}
          </CardFooter>
        </form>
      </Card>

      <section
        aria-labelledby="listing-preview-title"
        className="lg:sticky lg:top-24"
      >
        <h2
          id="listing-preview-title"
          className="mb-3 text-xs font-semibold tracking-[0.16em] text-primary uppercase"
        >
          Live preview
        </h2>
        <Card
          aria-label="Listing preview"
          className="gap-0 overflow-hidden p-0 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(15rem,0.85fr)]"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-muted lg:aspect-auto lg:min-h-[620px]">
            {photos[0] ? (
              <Image
                src={photos[0].previewUrl}
                alt={`Preview of ${photos[0].file.name}`}
                fill
                unoptimized
                sizes="(min-width: 1024px) 36vw, 100vw"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
                <ImagePlus aria-hidden="true" className="size-10 text-primary/70" />
                <span className="text-sm font-medium">Your first photo appears here</span>
              </div>
            )}
            <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm">
              Preview
            </span>
          </div>
          <CardContent className="flex flex-col gap-5 p-5 sm:p-7 lg:min-h-[620px]">
            <div>
              <p className="text-2xl font-bold tracking-tight text-primary">
                {formattedPrice}
              </p>
              <h3 className="mt-2 break-words text-xl font-bold tracking-tight">
                {title.trim() || "Your listing title"}
              </h3>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary"
                />
                <span>{location.trim() || "Your location"}</span>
              </p>
            </div>
            <dl className="grid gap-3 border-y border-border/70 py-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Category</dt>
                <dd className="text-right font-semibold">
                  {selectedCategory?.label ?? "Choose a category"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Listing type</dt>
                <dd className="text-right font-semibold">{listingType.label}</dd>
              </div>
            </dl>
            <div>
              <h3 className="text-sm font-semibold">Description</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                {description.trim() || "Your description will appear here."}
              </p>
            </div>
            <div className="mt-auto border-t border-border/70 pt-4">
              <p className="text-sm font-semibold">Seller profile</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Your account information will appear with the published listing.
              </p>
            </div>
          </CardContent>
        </Card>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          This preview updates as you edit. Photos and listing details are
          uploaded when you publish.
        </p>
      </section>
    </div>
  );
}
