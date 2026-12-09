GRANT SELECT (
  id,
  seller_id,
  category_id,
  title,
  description,
  price,
  location,
  status,
  created_at,
  updated_at
)
ON public.listings
TO anon, authenticated;
