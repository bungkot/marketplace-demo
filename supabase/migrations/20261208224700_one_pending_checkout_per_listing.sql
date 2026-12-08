CREATE UNIQUE INDEX IF NOT EXISTS orders_one_pending_per_listing_idx
  ON public.orders(listing_id)
  WHERE status = 'pending';
