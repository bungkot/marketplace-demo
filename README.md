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

- `/` browses all sample listings.
- `/category/[slug]` displays a category; known categories, including `/category/electronics`, are generated from the sample category list.
- `/item/[id]` displays a sample listing detail page.
- `/create` lets you choose a listing type, and `/create/item` provides a form preview.

Listings and categories use local mock data. The create form validates and
previews listing details and local photo selections, but does not upload to a
server, publish, or persist listings. Item detail pages show sample seller
information; their message form validates locally and does not send messages.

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
