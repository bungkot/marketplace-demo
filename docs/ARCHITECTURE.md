## 🏗️ **Architecture Decisions**

### Frontend Architecture:

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API route handlers
│   ├── (pages)/           # Application pages
│   └── globals.css        # Global styles
├── components/
│   ├── ui/                # Reusable UI components
│   ├── layout/            # Layout components
│   └── marketplace/       # Feature-specific components
└── lib/                   # Utilities and configurations

```

### Route access:

- The homepage (`/`) is public. Logged-out visitors see only **Sign In**; signed-in visitors see **Create Listing**.
- Other rendered pages require an authenticated Supabase session. Unauthenticated visitors are redirected to `/auth` with their requested path preserved for after sign-in.
- `/auth` and `/auth/callback` remain available to complete authentication. Signed-in visitors opening `/auth` return to the homepage.
- Authenticated visitors see **Logout** on non-home pages. Signing out returns them to `/auth`.
- API routes must continue to enforce their own access rules; the page proxy is not a replacement for API authorization.

### Database Architecture:

```sql
listings (main entities)
├── id (UUID, primary key)
├── title, description, price
├── category, location
├── seller_email
├── image_url
└── timestamps

messages (relationships)
├── id (UUID, primary key)
├── listing_id (foreign key)
├── buyer_email, seller_email
├── message
└── timestamp

storage/listing-images (file storage)

```

### API Architecture:

```
RESTful endpoints with:
├── Proper HTTP methods (GET, POST)
├── Status codes (200, 201, 400, 404, 500)
├── Error handling and validation
├── Type-safe responses
└── Security considerations
```

### Messaging:

- Buyers can send a message from an active listing's detail page; sending requires authentication.
- Each new message stores the authenticated buyer as `sender_id` and the listing owner as `recipient_id`.
- Authenticated sellers view incoming messages in the `/create` sidebar, below the listing setup card; `/messages` redirects to `/create`.
- The inbox API derives the recipient from the authenticated session and paginates results; clients cannot choose another user's inbox.
- Message access is additionally restricted by the `messages` table's participant-only RLS policy.
