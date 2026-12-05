export const MAX_LISTING_PHOTOS = 5;
export const MAX_LISTING_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;

export type ListingPhotoValidation = {
  accepted: File[];
  errors: string[];
};

export function validateListingPhotos(
  files: readonly File[],
  currentCount = 0,
): ListingPhotoValidation {
  const accepted: File[] = [];
  const errors: string[] = [];

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      errors.push(`${file.name}: choose an image file.`);
      continue;
    }

    if (file.size > MAX_LISTING_PHOTO_SIZE_BYTES) {
      errors.push(`${file.name}: images must be 5 MB or smaller.`);
      continue;
    }

    if (currentCount + accepted.length >= MAX_LISTING_PHOTOS) {
      errors.push(`You can add up to ${MAX_LISTING_PHOTOS} photos.`);
      continue;
    }

    accepted.push(file);
  }

  return { accepted, errors: [...new Set(errors)] };
}
