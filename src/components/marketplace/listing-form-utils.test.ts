import { describe, expect, it } from "vitest";
import {
  MAX_LISTING_PHOTO_SIZE_BYTES,
  MAX_LISTING_PHOTOS,
  validateListingPhotos,
} from "./listing-form-utils";

describe("validateListingPhotos", () => {
  it("accepts images within the count and size limits", () => {
    const photo = new File(["photo"], "camera.png", { type: "image/png" });

    expect(validateListingPhotos([photo])).toEqual({
      accepted: [photo],
      errors: [],
    });
  });

  it("rejects non-images and oversized files without rejecting valid images", () => {
    const photo = new File(["photo"], "camera.png", { type: "image/png" });
    const document = new File(["text"], "notes.txt", { type: "text/plain" });
    const oversizedPhoto = new File(
      [new Uint8Array(MAX_LISTING_PHOTO_SIZE_BYTES + 1)],
      "large.png",
      { type: "image/png" },
    );

    const result = validateListingPhotos([document, oversizedPhoto, photo]);

    expect(result.accepted).toEqual([photo]);
    expect(result.errors).toEqual([
      "notes.txt: choose an image file.",
      "large.png: images must be 5 MB or smaller.",
    ]);
  });

  it("enforces the maximum across existing and newly selected photos", () => {
    const photos = Array.from(
      { length: 2 },
      (_, index) =>
        new File([`photo-${index}`], `photo-${index}.jpg`, {
          type: "image/jpeg",
        }),
    );

    const result = validateListingPhotos(
      photos,
      MAX_LISTING_PHOTOS - 1,
    );

    expect(result.accepted).toHaveLength(1);
    expect(result.errors).toEqual([
      `You can add up to ${MAX_LISTING_PHOTOS} photos.`,
    ]);
  });
});
