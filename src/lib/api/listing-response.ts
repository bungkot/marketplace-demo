import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { throwSupabaseError } from "@/lib/api/http";

type ListingRow = Pick<
  Database["public"]["Tables"]["listings"]["Row"],
  | "id"
  | "seller_id"
  | "category_id"
  | "title"
  | "description"
  | "price"
  | "location"
  | "status"
  | "created_at"
  | "updated_at"
>;

export const LISTING_SELECT =
  "id, seller_id, category_id, title, description, price, location, status, created_at, updated_at";

export type ListingApiItem = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  location: string;
  status: ListingRow["status"];
  categoryId: string | null;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string } | null;
  seller: { id: string; displayName: string } | null;
  images: {
    id: string;
    objectPath: string;
    sortOrder: number;
    url: string;
  }[];
};

async function getImageMap(
  supabase: SupabaseClient<Database>,
  listingIds: string[],
): Promise<Map<string, ListingApiItem["images"]>> {
  if (listingIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabase
    .from("listing_images")
    .select("id, listing_id, object_path, sort_order")
    .in("listing_id", listingIds)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throwSupabaseError(error, "listing image lookup");
  }

  const images = new Map<string, ListingApiItem["images"]>();
  for (const image of data ?? []) {
    const listingImages = images.get(image.listing_id) ?? [];
    listingImages.push({
      id: image.id,
      objectPath: image.object_path,
      sortOrder: image.sort_order,
      url: supabase.storage
        .from("listing-images")
        .getPublicUrl(image.object_path).data.publicUrl,
    });
    images.set(image.listing_id, listingImages);
  }
  return images;
}

async function getSellerMap(
  supabase: SupabaseClient<Database>,
  sellerIds: string[],
): Promise<Map<string, ListingApiItem["seller"]>> {
  if (sellerIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", sellerIds);

  if (error) {
    throwSupabaseError(error, "seller profile lookup");
  }

  return new Map(
    (data ?? []).map((profile) => [
      profile.id,
      { id: profile.id, displayName: profile.display_name },
    ]),
  );
}

async function getCategoryMap(
  supabase: SupabaseClient<Database>,
  categoryIds: string[],
): Promise<Map<string, ListingApiItem["category"]>> {
  if (categoryIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .in("id", categoryIds);

  if (error) {
    throwSupabaseError(error, "category lookup");
  }

  return new Map(
    (data ?? []).map((category) => [
      category.id,
      { id: category.id, name: category.name },
    ]),
  );
}

export async function toListingApiItems(
  supabase: SupabaseClient<Database>,
  listings: ListingRow[],
): Promise<ListingApiItem[]> {
  const listingIds = listings.map(({ id }) => id);
  const sellerIds = [
    ...new Set(
      listings.flatMap(({ seller_id }) => (seller_id ? [seller_id] : [])),
    ),
  ];
  const categoryIds = [
    ...new Set(
      listings.flatMap(({ category_id }) => (category_id ? [category_id] : [])),
    ),
  ];

  const [images, sellers, categories] = await Promise.all([
    getImageMap(supabase, listingIds),
    getSellerMap(supabase, sellerIds),
    getCategoryMap(supabase, categoryIds),
  ]);

  return listings.map((listing) => ({
    id: listing.id,
    title: listing.title,
    description: listing.description,
    price: listing.price,
    location: listing.location,
    status: listing.status,
    categoryId: listing.category_id,
    createdAt: listing.created_at,
    updatedAt: listing.updated_at,
    category: listing.category_id
      ? (categories.get(listing.category_id) ?? null)
      : null,
    seller: listing.seller_id ? (sellers.get(listing.seller_id) ?? null) : null,
    images: images.get(listing.id) ?? [],
  }));
}
