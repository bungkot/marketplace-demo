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