export const listingTypes = [
  {
    id: "item",
    label: "Item for sale",
    description: "Sell everyday items to people in your community.",
    defaultCategoryId: null,
  },
  {
    id: "vehicle",
    label: "Vehicle",
    description: "List a car, bike, or other vehicle.",
    defaultCategoryId: "vehicles",
  },
  {
    id: "property",
    label: "Property rental",
    description: "Share a home or apartment available to rent.",
    defaultCategoryId: "property-rentals",
  },
] as const;

export type ListingType = (typeof listingTypes)[number];
export type ListingTypeId = ListingType["id"];

export function getListingType(typeId: string | undefined): ListingType {
  return listingTypes.find(({ id }) => id === typeId) ?? listingTypes[0];
}
