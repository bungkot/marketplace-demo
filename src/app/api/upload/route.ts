import { randomUUID } from "node:crypto";
import {
  ApiError,
  apiHandlerWithoutRouteContext,
  assertContentLengthAtMost,
  assertSameOrigin,
  jsonResponse,
  readBodyBytes,
  throwSupabaseError,
} from "@/lib/api/http";
import { requireUserId } from "@/lib/api/auth";
import {
  MAX_IMAGE_REQUEST_BYTES,
  parseUploadFormData,
  validateImageFile,
} from "@/lib/api/validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const IMAGE_BUCKET = "listing-images";

export const POST = apiHandlerWithoutRouteContext(async (request, responseHeaders) => {
  assertSameOrigin(request);

  const contentType = request.headers.get("content-type");
  if (!contentType?.toLowerCase().startsWith("multipart/form-data;")) {
    throw new ApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Send the image as multipart/form-data.",
    );
  }
  assertContentLengthAtMost(request, MAX_IMAGE_REQUEST_BYTES);

  const supabase = await createServerSupabaseClient(responseHeaders);
  const userId = await requireUserId(supabase);
  const body = await readBodyBytes(request, MAX_IMAGE_REQUEST_BYTES);
  const boundedBody = new ArrayBuffer(body.byteLength);
  new Uint8Array(boundedBody).set(body);

  let formData: FormData;
  try {
    formData = await new Response(boundedBody, {
      headers: { "content-type": contentType },
    }).formData();
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError(400, "INVALID_FORM_DATA", "The upload form is invalid.");
    }
    throw error;
  }

  const { listingId, file } = parseUploadFormData(formData);
  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, seller_id")
    .eq("id", listingId)
    .maybeSingle();

  if (listingError) {
    throwSupabaseError(listingError, "image listing lookup");
  }
  if (!listing || listing.seller_id !== userId) {
    throw new ApiError(404, "NOT_FOUND", "Listing not found.");
  }

  const { count, error: countError } = await supabase
    .from("listing_images")
    .select("id", { count: "exact", head: true })
    .eq("listing_id", listingId);

  if (countError) {
    throwSupabaseError(countError, "listing image count");
  }
  if ((count ?? 0) >= 5) {
    throw new ApiError(
      409,
      "IMAGE_LIMIT_REACHED",
      "A listing can have at most 5 images.",
    );
  }

  const validatedImage = await validateImageFile(file);
  const objectPath = `${userId}/${listingId}/${randomUUID()}.${validatedImage.extension}`;
  const { error: uploadError } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(objectPath, validatedImage.content, {
      contentType: validatedImage.contentType,
      upsert: false,
    });

  if (uploadError) {
    throwSupabaseError(uploadError, "image upload");
  }

  const { data: image, error: imageError } = await supabase
    .from("listing_images")
    .insert({
      listing_id: listingId,
      object_path: objectPath,
    })
    .select("id, listing_id, object_path, sort_order, created_at")
    .single();

  if (imageError) {
    try {
      const { error: cleanupError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .remove([objectPath]);
      if (cleanupError) {
        console.error("Unable to clean up unlinked uploaded image", {
          code: cleanupError.name,
        });
      }
    } catch (cleanupError) {
      console.error("Unable to clean up unlinked uploaded image", cleanupError);
    }
    throwSupabaseError(imageError, "image metadata creation");
  }

  return jsonResponse(
    {
      data: {
        id: image.id,
        listingId: image.listing_id,
        objectPath: image.object_path,
        sortOrder: image.sort_order,
        url: supabase.storage.from(IMAGE_BUCKET).getPublicUrl(objectPath).data
          .publicUrl,
      },
    },
    201,
    responseHeaders,
  );
});
