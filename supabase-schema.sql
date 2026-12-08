-- Marketplace schema for Supabase. Safe to run on a fresh project or to upgrade
-- the original email-based listings/messages tables without deleting their data.
BEGIN;

CREATE TABLE IF NOT EXISTS public.categories (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.categories (id, name)
VALUES
  ('vehicles', 'Vehicles'),
  ('property-rentals', 'Property Rentals'),
  ('apparel', 'Apparel'),
  ('electronics', 'Electronics'),
  ('entertainment', 'Entertainment'),
  ('free-stuff', 'Free Stuff'),
  ('garden', 'Garden'),
  ('home-goods', 'Home Goods'),
  ('home-improvement', 'Home Improvement'),
  ('musical-instruments', 'Musical Instruments'),
  ('pet-supplies', 'Pet Supplies'),
  ('toys-games', 'Toys & Games')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL
    CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.profiles (id, display_name)
SELECT
  id,
  COALESCE(
    NULLIF(btrim(raw_user_meta_data ->> 'display_name'), ''),
    'Marketplace member'
  )
FROM auth.users
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.create_profile_for_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(btrim(NEW.raw_user_meta_data ->> 'display_name'), ''),
      'Marketplace member'
    )
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.create_profile_for_new_user() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS create_profile_after_signup ON auth.users;
CREATE TRIGGER create_profile_after_signup
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.create_profile_for_new_user();

CREATE TABLE IF NOT EXISTS public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid,
  seller_email text,
  category_id text,
  title text NOT NULL,
  description text,
  price numeric(12, 2) NOT NULL,
  location text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS seller_id uuid,
  ADD COLUMN IF NOT EXISTS seller_email text,
  ADD COLUMN IF NOT EXISTS category_id text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES public.listings(id) ON DELETE CASCADE,
  sender_id uuid,
  recipient_id uuid,
  body text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS sender_id uuid,
  ADD COLUMN IF NOT EXISTS recipient_id uuid,
  ADD COLUMN IF NOT EXISTS body text,
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

ALTER TABLE public.listings
  ALTER COLUMN price TYPE numeric(12, 2),
  ALTER COLUMN location SET DEFAULT '';

UPDATE public.listings
SET location = ''
WHERE location IS NULL;

UPDATE public.listings
SET created_at = now()
WHERE created_at IS NULL;

UPDATE public.listings
SET updated_at = COALESCE(updated_at, created_at, now())
WHERE updated_at IS NULL;

ALTER TABLE public.listings
  ALTER COLUMN location SET NOT NULL,
  ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN created_at SET NOT NULL,
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL;

UPDATE public.messages
SET created_at = now()
WHERE created_at IS NULL;

ALTER TABLE public.messages
  ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN created_at SET NOT NULL;

CREATE TABLE IF NOT EXISTS public.listing_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  object_path text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.enforce_listing_image_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  image_count integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(NEW.listing_id::text));
  SELECT count(*) INTO image_count
  FROM public.listing_images
  WHERE listing_id = NEW.listing_id;

  IF image_count >= 5 THEN
    RAISE EXCEPTION 'A listing can have at most 5 images.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_listing_image_limit ON public.listing_images;
CREATE TRIGGER enforce_listing_image_limit
BEFORE INSERT ON public.listing_images
FOR EACH ROW EXECUTE FUNCTION public.enforce_listing_image_limit();

-- Migrate ownership and category data when upgrading the original schema.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'listings'
      AND column_name = 'seller_email'
  ) THEN
    EXECUTE $sql$
      UPDATE public.listings AS listing
      SET seller_id = user_account.id
      FROM auth.users AS user_account
      WHERE listing.seller_id IS NULL
        AND lower(btrim(listing.seller_email)) = lower(user_account.email)
    $sql$;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'listings'
      AND column_name = 'category'
  ) THEN
    EXECUTE $sql$
      UPDATE public.listings AS listing
      SET category_id = category.id
      FROM public.categories AS category
      WHERE listing.category_id IS NULL
        AND (
          lower(btrim(listing.category)) = lower(category.id)
          OR lower(btrim(listing.category)) = lower(category.name)
        )
    $sql$;
  END IF;

  UPDATE public.listings
  SET status = 'draft'
  WHERE status = 'active'
    AND (seller_id IS NULL OR category_id IS NULL);

  UPDATE public.listings
  SET seller_email = NULL
  WHERE seller_email IS NOT NULL
    AND btrim(seller_email) = '';

  UPDATE public.listings
  SET seller_email = lower(btrim(seller_email))
  WHERE seller_email IS NOT NULL
    AND seller_email <> lower(btrim(seller_email));

  UPDATE public.listings AS listing
  SET seller_email = lower(btrim(user_account.email))
  FROM auth.users AS user_account
  WHERE listing.seller_email IS NULL
    AND listing.seller_id = user_account.id
    AND user_account.email IS NOT NULL
    AND btrim(user_account.email) <> '';

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'messages'
      AND column_name = 'buyer_email'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'messages'
      AND column_name = 'seller_email'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'messages'
      AND column_name = 'message'
  ) THEN
    EXECUTE $sql$
      UPDATE public.messages AS old_message
      SET
        sender_id = buyer.id,
        recipient_id = seller.id,
        body = old_message.message
      FROM auth.users AS buyer, auth.users AS seller
      WHERE old_message.sender_id IS NULL
        AND lower(btrim(old_message.buyer_email)) = lower(buyer.email)
        AND lower(btrim(old_message.seller_email)) = lower(seller.email)
    $sql$;
  END IF;
END;
$$;

-- Keep legacy email columns and values during migration, but they are not
-- required for new writes and are never granted to API roles below.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'listings'
      AND column_name = 'seller_email'
  ) THEN
    ALTER TABLE public.listings ALTER COLUMN seller_email DROP NOT NULL;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'listings'
      AND column_name = 'category'
  ) THEN
    ALTER TABLE public.listings ALTER COLUMN category DROP NOT NULL;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'messages'
      AND column_name = 'buyer_email'
  ) THEN
    ALTER TABLE public.messages ALTER COLUMN buyer_email DROP NOT NULL;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'messages'
      AND column_name = 'seller_email'
  ) THEN
    ALTER TABLE public.messages ALTER COLUMN seller_email DROP NOT NULL;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'messages'
      AND column_name = 'message'
  ) THEN
    ALTER TABLE public.messages ALTER COLUMN message DROP NOT NULL;
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.listings'::regclass
      AND conname = 'listings_seller_id_fkey'
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_seller_id_fkey
      FOREIGN KEY (seller_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.listings'::regclass
      AND conname = 'listings_category_id_fkey'
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_category_id_fkey
      FOREIGN KEY (category_id) REFERENCES public.categories(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.messages'::regclass
      AND conname = 'messages_sender_id_fkey'
  ) THEN
    ALTER TABLE public.messages
      ADD CONSTRAINT messages_sender_id_fkey
      FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.messages'::regclass
      AND conname = 'messages_recipient_id_fkey'
  ) THEN
    ALTER TABLE public.messages
      ADD CONSTRAINT messages_recipient_id_fkey
      FOREIGN KEY (recipient_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.listings'::regclass
      AND conname = 'listings_title_valid'
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_title_valid
      CHECK (char_length(btrim(title)) BETWEEN 1 AND 120) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.listings'::regclass
      AND conname = 'listings_price_nonnegative'
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_price_nonnegative
      CHECK (price >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.listings'::regclass
      AND conname = 'listings_status_valid'
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_status_valid
      CHECK (status IN ('draft', 'active', 'sold')) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.listings'::regclass
      AND conname = 'listings_seller_email_normalized'
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_seller_email_normalized
      CHECK (
        seller_email IS NULL
        OR (
          seller_email <> ''
          AND seller_email = lower(btrim(seller_email))
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.messages'::regclass
      AND conname = 'messages_body_valid'
  ) THEN
    ALTER TABLE public.messages
      ADD CONSTRAINT messages_body_valid
      CHECK (body IS NOT NULL AND char_length(btrim(body)) BETWEEN 1 AND 2000)
      NOT VALID;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS listings_category_id_idx ON public.listings(category_id);
CREATE INDEX IF NOT EXISTS listings_seller_id_idx ON public.listings(seller_id);
CREATE INDEX IF NOT EXISTS listings_seller_email_idx
  ON public.listings(seller_email)
  WHERE seller_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS listings_status_created_at_idx
  ON public.listings(status, created_at DESC);
CREATE INDEX IF NOT EXISTS messages_listing_id_idx ON public.messages(listing_id);
CREATE INDEX IF NOT EXISTS messages_sender_id_idx ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS messages_recipient_id_idx ON public.messages(recipient_id);
CREATE INDEX IF NOT EXISTS listing_images_listing_order_idx
  ON public.listing_images(listing_id, sort_order);

CREATE TABLE IF NOT EXISTS public.seller_stripe_accounts (
  seller_email text PRIMARY KEY
    CHECK (
      seller_email <> ''
      AND seller_email = lower(btrim(seller_email))
    ),
  stripe_account_id text NOT NULL UNIQUE
    CHECK (btrim(stripe_account_id) <> ''),
  details_submitted boolean NOT NULL DEFAULT false,
  charges_enabled boolean NOT NULL DEFAULT false,
  payouts_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL
    REFERENCES public.listings(id) ON DELETE RESTRICT,
  buyer_email text,
  seller_email text NOT NULL
    CHECK (
      seller_email <> ''
      AND seller_email = lower(btrim(seller_email))
    ),
  stripe_checkout_session_id text NOT NULL UNIQUE
    CHECK (btrim(stripe_checkout_session_id) <> ''),
  stripe_payment_intent_id text UNIQUE
    CHECK (
      stripe_payment_intent_id IS NULL
      OR btrim(stripe_payment_intent_id) <> ''
    ),
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL DEFAULT 'usd'
    CHECK (currency ~ '^[a-z]{3}$'),
  platform_fee_amount bigint NOT NULL DEFAULT 0
    CHECK (
      platform_fee_amount >= 0
      AND platform_fee_amount <= amount_cents
    ),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'expired', 'failed', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orders_listing_id_created_at_idx
  ON public.orders(listing_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS orders_one_pending_per_listing_idx
  ON public.orders(listing_id)
  WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS orders_seller_email_created_at_idx
  ON public.orders(seller_email, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_at_idx
  ON public.orders(status, created_at DESC);

CREATE OR REPLACE FUNCTION public.sync_listing_seller_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  account_email text;
BEGIN
  IF NEW.seller_id IS NOT NULL THEN
    SELECT NULLIF(lower(btrim(user_account.email)), '')
    INTO account_email
    FROM auth.users AS user_account
    WHERE user_account.id = NEW.seller_id;

    NEW.seller_email := account_email;
  ELSE
    NEW.seller_email := NULLIF(lower(btrim(NEW.seller_email)), '');
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_listing_seller_email()
  FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS sync_listing_seller_email ON public.listings;
CREATE TRIGGER sync_listing_seller_email
BEFORE INSERT OR UPDATE OF seller_id, seller_email
ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.sync_listing_seller_email();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_listings_updated_at ON public.listings;
CREATE TRIGGER set_listings_updated_at
BEFORE UPDATE ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_seller_stripe_accounts_updated_at
  ON public.seller_stripe_accounts;
CREATE TRIGGER set_seller_stripe_accounts_updated_at
BEFORE UPDATE ON public.seller_stripe_accounts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_orders_updated_at ON public.orders;
CREATE TRIGGER set_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.complete_marketplace_order(
  p_checkout_session_id text,
  p_payment_intent_id text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_order public.orders%ROWTYPE;
BEGIN
  IF p_checkout_session_id IS NULL OR btrim(p_checkout_session_id) = '' THEN
    RAISE EXCEPTION 'Checkout Session ID is required.';
  END IF;

  IF p_payment_intent_id IS NULL OR btrim(p_payment_intent_id) = '' THEN
    RAISE EXCEPTION 'Payment Intent ID is required.';
  END IF;

  SELECT *
  INTO target_order
  FROM public.orders
  WHERE stripe_checkout_session_id = btrim(p_checkout_session_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF target_order.status = 'paid' THEN
    RETURN target_order.stripe_payment_intent_id
      IS NOT DISTINCT FROM btrim(p_payment_intent_id);
  END IF;

  IF target_order.status <> 'pending' THEN
    RETURN false;
  END IF;

  UPDATE public.listings
  SET status = 'sold'
  WHERE id = target_order.listing_id
    AND status = 'active';

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  UPDATE public.orders
  SET
    status = 'paid',
    stripe_payment_intent_id = btrim(p_payment_intent_id)
  WHERE id = target_order.id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_marketplace_order(text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_marketplace_order(text, text)
  TO service_role;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_stripe_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Replace any prior policies on these application tables with this policy set.
DO $$
DECLARE
  existing_policy record;
BEGIN
  FOR existing_policy IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('categories', 'profiles', 'listings', 'listing_images', 'messages')
  LOOP
    EXECUTE format(
      'DROP POLICY %I ON %I.%I',
      existing_policy.policyname,
      existing_policy.schemaname,
      existing_policy.tablename
    );
  END LOOP;
END;
$$;

CREATE POLICY "Categories are publicly readable"
ON public.categories FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Profiles are publicly readable"
ON public.profiles FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Users update their own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Active listings are public; owners can read their listings"
ON public.listings FOR SELECT TO anon, authenticated
USING (status = 'active' OR seller_id = (SELECT auth.uid()));

CREATE POLICY "Authenticated users create their own listings"
ON public.listings FOR INSERT TO authenticated
WITH CHECK (
  seller_id = (SELECT auth.uid())
  AND category_id IS NOT NULL
  AND char_length(btrim(title)) BETWEEN 1 AND 120
  AND price >= 0
  AND status IN ('draft', 'active')
);

CREATE POLICY "Owners update their own listings"
ON public.listings FOR UPDATE TO authenticated
USING (seller_id = (SELECT auth.uid()))
WITH CHECK (
  seller_id = (SELECT auth.uid())
  AND category_id IS NOT NULL
  AND char_length(btrim(title)) BETWEEN 1 AND 120
  AND price >= 0
);

CREATE POLICY "Owners delete their own listings"
ON public.listings FOR DELETE TO authenticated
USING (seller_id = (SELECT auth.uid()));

CREATE POLICY "Listing images follow listing visibility"
ON public.listing_images FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.listings AS listing
    WHERE listing.id = listing_images.listing_id
      AND (listing.status = 'active' OR listing.seller_id = (SELECT auth.uid()))
  )
);

CREATE POLICY "Owners add images to their listings"
ON public.listing_images FOR INSERT TO authenticated
WITH CHECK (
  (storage.foldername(object_path))[1] = (SELECT auth.uid())::text
  AND EXISTS (
    SELECT 1 FROM public.listings AS listing
    WHERE listing.id = listing_images.listing_id
      AND listing.seller_id = (SELECT auth.uid())
  )
);

CREATE POLICY "Owners remove images from their listings"
ON public.listing_images FOR DELETE TO authenticated
USING (
  (storage.foldername(object_path))[1] = (SELECT auth.uid())::text
  AND EXISTS (
    SELECT 1 FROM public.listings AS listing
    WHERE listing.id = listing_images.listing_id
      AND listing.seller_id = (SELECT auth.uid())
  )
);

CREATE POLICY "Participants can read their messages"
ON public.messages FOR SELECT TO authenticated
USING (
  sender_id = (SELECT auth.uid())
  OR recipient_id = (SELECT auth.uid())
);

CREATE POLICY "Authenticated buyers can message listing owners"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = (SELECT auth.uid())
  AND sender_id <> recipient_id
  AND listing_id IS NOT NULL
  AND char_length(btrim(body)) BETWEEN 1 AND 2000
  AND EXISTS (
    SELECT 1 FROM public.listings AS listing
    WHERE listing.id = messages.listing_id
      AND listing.seller_id = messages.recipient_id
      AND listing.status = 'active'
  )
);

CREATE POLICY "Recipients mark their messages as read"
ON public.messages FOR UPDATE TO authenticated
USING (recipient_id = (SELECT auth.uid()))
WITH CHECK (
  recipient_id = (SELECT auth.uid())
  AND read_at IS NOT NULL
);

REVOKE ALL ON TABLE
  public.categories,
  public.profiles,
  public.listings,
  public.listing_images,
  public.messages
FROM PUBLIC, anon, authenticated;
REVOKE ALL (seller_email) ON TABLE public.listings
  FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.categories TO anon, authenticated;
GRANT SELECT (id, display_name, created_at, updated_at)
  ON public.profiles TO anon, authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;

GRANT SELECT (
  id, seller_id, category_id, title, description, price, location, status,
  created_at, updated_at
) ON public.listings TO anon, authenticated;
GRANT INSERT (seller_id, category_id, title, description, price, location, status)
  ON public.listings TO authenticated;
GRANT UPDATE (category_id, title, description, price, location, status, updated_at)
  ON public.listings TO authenticated;
GRANT DELETE ON public.listings TO authenticated;

GRANT SELECT (id, listing_id, object_path, sort_order, created_at)
  ON public.listing_images TO anon, authenticated;
GRANT INSERT (listing_id, object_path, sort_order)
  ON public.listing_images TO authenticated;
GRANT DELETE ON public.listing_images TO authenticated;

GRANT SELECT (id, listing_id, sender_id, recipient_id, body, read_at, created_at)
  ON public.messages TO authenticated;
GRANT INSERT (listing_id, sender_id, recipient_id, body)
  ON public.messages TO authenticated;
GRANT UPDATE (read_at) ON public.messages TO authenticated;

REVOKE ALL ON TABLE public.seller_stripe_accounts, public.orders
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.seller_stripe_accounts, public.orders
  TO service_role;
GRANT SELECT (id, seller_email, status, price, title) ON public.listings
  TO service_role;

INSERT INTO storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
VALUES (
  'listing-images',
  'listing-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Anyone can upload listing images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view listing images" ON storage.objects;
DROP POLICY IF EXISTS "Listing images upload by owner" ON storage.objects;
DROP POLICY IF EXISTS "Listing images delete by owner" ON storage.objects;

CREATE POLICY "Listing images upload by owner"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'listing-images'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

CREATE POLICY "Listing images delete by owner"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'listing-images'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

COMMIT;
