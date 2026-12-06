This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Marketplace routes

- `/` browses active listings from Supabase.
- `/category/[slug]` filters listings by category; known categories, including
  `/category/electronics`, are generated from the marketplace category list.
- `/item/[id]` displays a listing and its seller information from Supabase.
- `/create` lets you choose a listing type, and `/create/item` publishes a
  listing and uploads its photos.
- `/auth` supports email/password sign-in and account creation.

Search and category filters load data from the listing API. The create form,
photo uploads, and seller messaging also use the Supabase-backed API routes.
Creating listings, uploading photos, and sending messages require a signed-in
account. Messages can be sent, but a message inbox is not implemented.

## Supabase setup

To configure a Supabase project:

1. Create a Supabase project and run [`supabase-schema.sql`](./supabase-schema.sql)
   in its SQL Editor.
2. Copy [`.env.example`](./.env.example) to `.env.local` and set
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from
   the project's Connect panel.
3. In Supabase Auth URL configuration, allow the local callback URL
   `http://localhost:3000/auth/callback` and the matching callback URL for each
   deployed environment.
4. Restart the Next.js development server after changing environment variables.

The SQL enables RLS, makes active listings and categories public, limits listing
changes and image uploads to authenticated owners, and restricts messages to
their sender and recipient. The `listing-images` bucket is public for image
display, but uploads require authentication and a user-owned folder. Never put
a Supabase secret or service-role key in a `NEXT_PUBLIC_*` variable.
See the [RLS policy matrix](./docs/RLS-POLICY-MATRIX.md) for a table of access
rules and a prompt for reviewing them with Supabase AI.

The schema also upgrades the original email-based tables without deleting
their rows. It attempts to associate legacy records with matching Supabase
Auth users; listings it cannot associate with an owner and category are moved
to draft, while unmatched messages stay private. Legacy email columns are
retained but are not granted to API roles. Review the migrated records before
removing those columns.

`getSupabaseClient()` in [`src/lib/supabase.ts`](./src/lib/supabase.ts) creates
a typed browser client for authentication and reports a clear error if
configuration is missing. Sign-up stores the display name for the profile
trigger and exchanges email confirmation codes at `/auth/callback`. The
server-side client in [`src/lib/supabase/server.ts`](./src/lib/supabase/server.ts)
uses request cookies and is created per request; write APIs verify the user
with Supabase Auth and rely on database RLS for authorization.

## API routes

- `GET /api/listings` supports title `search`, `category`, `location`,
  `minPrice`, `maxPrice`, `sort` (`newest`, `price-asc`, or `price-desc`),
  `limit`, and `offset`. It returns active listings with their category, public
  seller name, images, and pagination metadata.
- `POST /api/listings` accepts JSON fields `title`, `categoryId`, `price`,
  `location`, and optional `description` and `status` (`active` or `draft`).
- `GET /api/listings/:id` returns a visible listing by UUID.
- `GET /api/messages?listingId=:uuid` returns messages visible to the signed-in
  sender or recipient. `POST /api/messages` accepts `listingId` and `body`; the
  seller is resolved from the listing rather than trusted from the request.
- `POST /api/upload` accepts `multipart/form-data` with `listingId` and one
  `file` per request. Only JPEG, PNG, GIF, WebP, and AVIF files up to 5 MB are
  accepted, with at most five images per listing.

Listing creation, messaging, and uploads require a valid Supabase Auth session
cookie and a same-origin request. Database RLS remains authoritative if a
handler check is bypassed. The marketplace UI calls these endpoints. Add
deployment-level rate limiting before exposing write endpoints publicly.

## Testing

Run unit and component integration tests with Vitest:

```bash
npm test
```

Run the end-to-end suite in Chromium. This builds the app before Playwright starts it:

```bash
npx playwright install chromium
npm run test:e2e
```

Run both suites with `npm run test:all`. Use `npm run test:watch` while developing tests.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
