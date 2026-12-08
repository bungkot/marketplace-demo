BEGIN;

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS seller_email text;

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

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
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
END;
$$;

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

CREATE INDEX IF NOT EXISTS listings_seller_email_idx
  ON public.listings(seller_email)
  WHERE seller_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS orders_listing_id_created_at_idx
  ON public.orders(listing_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_seller_email_created_at_idx
  ON public.orders(seller_email, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_at_idx
  ON public.orders(status, created_at DESC);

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

DROP TRIGGER IF EXISTS set_seller_stripe_accounts_updated_at
  ON public.seller_stripe_accounts;
CREATE TRIGGER set_seller_stripe_accounts_updated_at
BEFORE UPDATE ON public.seller_stripe_accounts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_orders_updated_at ON public.orders;
CREATE TRIGGER set_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.seller_stripe_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.seller_stripe_accounts, public.orders
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.seller_stripe_accounts, public.orders
  TO service_role;

REVOKE ALL ON TABLE public.listings
  FROM PUBLIC, anon, authenticated;
REVOKE ALL (seller_email) ON TABLE public.listings
  FROM PUBLIC, anon, authenticated;
GRANT DELETE ON TABLE public.listings TO authenticated;
GRANT SELECT (id, seller_email, status, price, title) ON public.listings
  TO service_role;

COMMIT;
