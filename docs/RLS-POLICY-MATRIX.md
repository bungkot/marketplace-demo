# Supabase RLS Policy Matrix

This document describes the intended row-level access rules represented in
[`../supabase-schema.sql`](../supabase-schema.sql). It is a reference for reviewing
or discussing the policies with Supabase AI; it does not confirm that the SQL has
been applied to a Supabase project.

## Database tables

| Table | Action | Role | Access rule |
|---|---|---|---|
| `categories` | `SELECT` | `anon`, `authenticated` | All categories are readable. No write access is granted to these roles. |
| `profiles` | `SELECT` | `anon`, `authenticated` | Profiles are readable. Column grants expose only `id`, `display_name`, `created_at`, and `updated_at`. |
| `profiles` | `UPDATE` | `authenticated` | A user may update only their own profile (`id = auth.uid()`); column grants allow only `display_name`. |
| `listings` | `SELECT` | `anon`, `authenticated` | Anyone may read `active` listings. A seller may also read their own listings in any status. |
| `listings` | `INSERT` | `authenticated` | `seller_id` must equal `auth.uid()`; category is required, trimmed title must be 1–120 characters, price must be non-negative, and initial status must be `draft` or `active`. |
| `listings` | `UPDATE` | `authenticated` | Only the owner may update. `seller_id` is not an updateable column; category and title must remain valid and price non-negative. |
| `listings` | `DELETE` | `authenticated` | Only the owner may delete. |
| `listing_images` | `SELECT` | `anon`, `authenticated` | Image metadata is readable when its listing is active or belongs to the current user. |
| `listing_images` | `INSERT` | `authenticated` | The object path must start with the user's UID, and the referenced listing must belong to that user. A trigger limits each listing to five images. |
| `listing_images` | `DELETE` | `authenticated` | The image path must start with the user's UID, and its listing must belong to that user. |
| `messages` | `SELECT` | `authenticated` | A user may read a message only if they are its sender or recipient. |
| `messages` | `INSERT` | `authenticated` | `sender_id` must equal `auth.uid()` and differ from the recipient; the body must be 1–2000 trimmed characters; the listing must be active and owned by the recipient. |
| `messages` | `UPDATE` | `authenticated` | Only the recipient may update a message, and `read_at` must be non-null. Column grants permit updating only `read_at`. |
| `messages` | `DELETE` | — | No delete policy or delete grant is provided to `anon` or `authenticated`. |

## Storage bucket

| Bucket | Action | Role | Access rule |
|---|---|---|---|
| `listing-images` | Read/download | Public | The bucket is public, so files can be downloaded by anyone with the URL. Storage RLS does not make these files private. |
| `listing-images` | Upload (`INSERT`) | `authenticated` | The first folder in the object name must equal the user's UID. The bucket allows JPEG, PNG, GIF, WebP, or AVIF up to 5 MB. |
| `listing-images` | Delete (`DELETE`) | `authenticated` | The first folder in the object name must equal the user's UID. |
| `listing-images` | Update (`UPDATE`) | — | No update policy is provided. |

## Review notes

- RLS controls which rows match a request. SQL privileges (`GRANT`) separately
  limit which tables, actions, and columns API roles can use; verify both.
- `anon` is intentionally allowed to read categories, public profile names,
  active listings, and visible listing-image metadata.
- The bucket is intentionally public for image display. If images should be
  private, change the bucket and access design rather than relying on table RLS.
- These rules describe the checked-in SQL only. Confirm the live Supabase
  project's schema and policies before assuming they are deployed.

## Prompt for Supabase AI

> Review the actual Supabase project's schema, grants, RLS policies, and Storage
> policies against `docs/RLS-POLICY-MATRIX.md`. First report which rules match,
> are missing, or are broader than specified. Do not assume the checked-in SQL
> has already been applied. Do not change data, remove unrelated policies, or
> run destructive migrations. Show any proposed SQL and explain its impact
> before applying it. Verify both RLS and SQL grants. Preserve public access to
> active listings and listing images only if that matches the intended product
> behavior.
