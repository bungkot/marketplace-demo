import { ApiError } from "./http";
import type { ListingStatus } from "@/lib/database.types";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CATEGORY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PRICE = 9_999_999_999.99;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_REQUEST_LIMIT = MAX_IMAGE_BYTES + 64 * 1024;

export type ListingCreateInput = {
  title: string;
  description: string | null;
  price: number;
  location: string;
  categoryId: string;
  status: Extract<ListingStatus, "active" | "draft">;
};

export type ListingFilters = {
  search: string | undefined;
  categoryId: string | undefined;
  location: string | undefined;
  minPrice: number | undefined;
  maxPrice: number | undefined;
  sort: "newest" | "price-asc" | "price-desc";
  limit: number;
  offset: number;
};

export type MessageCreateInput = {
  listingId: string;
  body: string;
};

export type CheckoutCreateInput = {
  listingId: string;
};

export type UploadInput = {
  listingId: string;
  file: File;
};

export type ValidatedImage = {
  content: ArrayBuffer;
  contentType: string;
  extension: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null)
  );
}

function assertOnlyKeys(
  input: Record<string, unknown>,
  allowedKeys: readonly string[],
): void {
  const unknownKey = Object.keys(input).find((key) => !allowedKeys.includes(key));
  if (unknownKey) {
    throw new ApiError(400, "UNKNOWN_FIELD", `Unknown field: ${unknownKey}.`);
  }
}

function requiredString(
  input: Record<string, unknown>,
  key: string,
  maximumLength: number,
): string {
  const value = input[key];
  if (typeof value !== "string") {
    throw new ApiError(400, "INVALID_FIELD", `${key} must be a string.`);
  }

  const normalized = value.trim();
  if (!normalized || normalized.length > maximumLength) {
    throw new ApiError(
      400,
      "INVALID_FIELD",
      `${key} must be between 1 and ${maximumLength} characters.`,
    );
  }

  return normalized;
}

function singleQueryValue(
  query: URLSearchParams,
  key: string,
): string | undefined {
  const values = query.getAll(key);
  if (values.length > 1) {
    throw new ApiError(400, "INVALID_QUERY", `${key} may only be specified once.`);
  }
  return values[0];
}

function parseBoundedInteger(
  value: string | undefined,
  name: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  if (value === undefined) {
    return fallback;
  }

  if (!/^\d+$/.test(value)) {
    throw new ApiError(400, "INVALID_QUERY", `${name} must be an integer.`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new ApiError(
      400,
      "INVALID_QUERY",
      `${name} must be between ${minimum} and ${maximum}.`,
    );
  }

  return parsed;
}

function parsePrice(value: string | undefined, name: string): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(value)) {
    throw new ApiError(400, "INVALID_QUERY", `${name} must be a non-negative price.`);
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed > MAX_PRICE) {
    throw new ApiError(400, "INVALID_QUERY", `${name} is outside the supported range.`);
  }

  return parsed;
}

export function validateUuid(value: string, fieldName = "id"): string {
  if (!UUID_PATTERN.test(value)) {
    throw new ApiError(400, "INVALID_ID", `${fieldName} must be a UUID.`);
  }
  return value;
}

export function parseListingFilters(query: URLSearchParams): ListingFilters {
  const searchValue = singleQueryValue(query, "search");
  const search = searchValue?.trim() || undefined;
  if (search && search.length > 100) {
    throw new ApiError(400, "INVALID_QUERY", "search must be 100 characters or fewer.");
  }

  const categoryValue = singleQueryValue(query, "category");
  const categoryId =
    categoryValue === undefined || categoryValue === "all"
      ? undefined
      : categoryValue;
  if (categoryId && (categoryId.length > 60 || !CATEGORY_PATTERN.test(categoryId))) {
    throw new ApiError(400, "INVALID_QUERY", "category is invalid.");
  }

  const locationValue = singleQueryValue(query, "location");
  const location = locationValue?.trim() || undefined;
  if (location && location.length > 100) {
    throw new ApiError(400, "INVALID_QUERY", "location must be 100 characters or fewer.");
  }

  const minPrice = parsePrice(singleQueryValue(query, "minPrice"), "minPrice");
  const maxPrice = parsePrice(singleQueryValue(query, "maxPrice"), "maxPrice");
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new ApiError(400, "INVALID_QUERY", "minPrice cannot exceed maxPrice.");
  }

  const sortValue = singleQueryValue(query, "sort") ?? "newest";
  if (
    sortValue !== "newest" &&
    sortValue !== "price-asc" &&
    sortValue !== "price-desc"
  ) {
    throw new ApiError(400, "INVALID_QUERY", "sort is not supported.");
  }

  return {
    search,
    categoryId,
    location,
    minPrice,
    maxPrice,
    sort: sortValue,
    limit: parseBoundedInteger(
      singleQueryValue(query, "limit"),
      "limit",
      20,
      1,
      50,
    ),
    offset: parseBoundedInteger(
      singleQueryValue(query, "offset"),
      "offset",
      0,
      0,
      10_000,
    ),
  };
}

export function parseListingInput(value: unknown): ListingCreateInput {
  if (!isRecord(value)) {
    throw new ApiError(400, "INVALID_BODY", "The request body must be an object.");
  }
  assertOnlyKeys(value, [
    "title",
    "description",
    "price",
    "location",
    "categoryId",
    "status",
  ]);

  const title = requiredString(value, "title", 120);
  const location = requiredString(value, "location", 120);
  const categoryId = requiredString(value, "categoryId", 60);
  if (!CATEGORY_PATTERN.test(categoryId)) {
    throw new ApiError(400, "INVALID_FIELD", "categoryId is invalid.");
  }

  const price = value.price;
  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > MAX_PRICE ||
    !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(String(price))
  ) {
    throw new ApiError(400, "INVALID_FIELD", "price must be a non-negative amount with up to 2 decimals.");
  }

  let description: string | null = null;
  if (value.description !== undefined && value.description !== null) {
    if (typeof value.description !== "string" || value.description.length > 5_000) {
      throw new ApiError(
        400,
        "INVALID_FIELD",
        "description must be 5,000 characters or fewer.",
      );
    }
    description = value.description.trim() || null;
  }

  const status = value.status ?? "active";
  if (status !== "active" && status !== "draft") {
    throw new ApiError(400, "INVALID_FIELD", "status must be active or draft.");
  }

  return { title, description, price, location, categoryId, status };
}

export function parseSellerEmailInput(value: unknown): string {
  if (!isRecord(value)) {
    throw new ApiError(400, "INVALID_BODY", "The request body must be an object.");
  }
  assertOnlyKeys(value, ["email"]);

  const email = requiredString(value, "email", 254).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw new ApiError(400, "INVALID_EMAIL", "Enter a valid seller email address.");
  }

  return email;
}

export function parseCheckoutCreateInput(
  value: unknown,
): CheckoutCreateInput {
  if (!isRecord(value)) {
    throw new ApiError(400, "INVALID_BODY", "The request body must be an object.");
  }
  assertOnlyKeys(value, ["listingId"]);

  return {
    listingId: validateUuid(
      requiredString(value, "listingId", 36),
      "listingId",
    ),
  };
}

export function parseCheckoutAvailabilityQuery(
  query: URLSearchParams,
): string {
  for (const key of query.keys()) {
    if (key !== "listingId") {
      throw new ApiError(400, "INVALID_QUERY", `Unknown query parameter: ${key}.`);
    }
  }

  const listingId = singleQueryValue(query, "listingId");
  if (!listingId) {
    throw new ApiError(400, "INVALID_QUERY", "listingId is required.");
  }

  return validateUuid(listingId, "listingId");
}

export function parseMessageInput(value: unknown): MessageCreateInput {
  if (!isRecord(value)) {
    throw new ApiError(400, "INVALID_BODY", "The request body must be an object.");
  }
  assertOnlyKeys(value, ["listingId", "body"]);

  const listingId = validateUuid(requiredString(value, "listingId", 36), "listingId");
  const body = requiredString(value, "body", 2_000);
  return { listingId, body };
}

export function parsePagination(query: URLSearchParams): {
  limit: number;
  offset: number;
} {
  return {
    limit: parseBoundedInteger(
      singleQueryValue(query, "limit"),
      "limit",
      50,
      1,
      100,
    ),
    offset: parseBoundedInteger(
      singleQueryValue(query, "offset"),
      "offset",
      0,
      0,
      10_000,
    ),
  };
}

export function parseUploadFormData(formData: FormData): UploadInput {
  for (const key of formData.keys()) {
    if (key !== "listingId" && key !== "file") {
      throw new ApiError(400, "UNKNOWN_FIELD", `Unknown field: ${key}.`);
    }
  }

  const listingIds = formData.getAll("listingId");
  const files = formData.getAll("file");
  if (listingIds.length !== 1 || typeof listingIds[0] !== "string") {
    throw new ApiError(400, "INVALID_FIELD", "listingId must be specified once.");
  }
  if (files.length !== 1 || typeof files[0] === "string") {
    throw new ApiError(400, "INVALID_FIELD", "Upload exactly one file per request.");
  }

  return {
    listingId: validateUuid(listingIds[0], "listingId"),
    file: files[0],
  };
}

function startsWithAscii(
  bytes: Uint8Array,
  offset: number,
  expected: string,
): boolean {
  return (
    bytes.length >= offset + expected.length &&
    expected === String.fromCharCode(...bytes.subarray(offset, offset + expected.length))
  );
}

export async function validateImageFile(file: File): Promise<ValidatedImage> {
  if (file.size === 0) {
    throw new ApiError(400, "EMPTY_FILE", "The uploaded image is empty.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ApiError(413, "FILE_TOO_LARGE", "Images must be 5 MB or smaller.");
  }

  const contentType = file.type.toLowerCase();
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/avif": "avif",
  };
  const extension = extensions[contentType];
  if (!extension) {
    throw new ApiError(
      415,
      "UNSUPPORTED_IMAGE_TYPE",
      "Use a JPEG, PNG, GIF, WebP, or AVIF image.",
    );
  }

  const content = await file.arrayBuffer();
  const bytes = new Uint8Array(content);
  const signatureMatches =
    (contentType === "image/jpeg" &&
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff) ||
    (contentType === "image/png" &&
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      startsWithAscii(bytes, 1, "PNG\r\n\u001a\n")) ||
    (contentType === "image/gif" &&
      (startsWithAscii(bytes, 0, "GIF87a") ||
        startsWithAscii(bytes, 0, "GIF89a"))) ||
    (contentType === "image/webp" &&
      startsWithAscii(bytes, 0, "RIFF") &&
      startsWithAscii(bytes, 8, "WEBP")) ||
    (contentType === "image/avif" &&
      startsWithAscii(bytes, 4, "ftyp") &&
      (startsWithAscii(bytes, 8, "avif") ||
        startsWithAscii(bytes, 8, "avis")));

  if (!signatureMatches) {
    throw new ApiError(
      415,
      "INVALID_IMAGE_CONTENT",
      "The uploaded file does not match its image type.",
    );
  }

  return { content, contentType, extension };
}

export const MAX_IMAGE_REQUEST_BYTES = MAX_IMAGE_REQUEST_LIMIT;
