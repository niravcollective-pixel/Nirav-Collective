ALTER TABLE public.customer_reviews
  ADD COLUMN IF NOT EXISTS product_id uuid
  REFERENCES public.products(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS customer_reviews_product_display_idx
  ON public.customer_reviews (product_id, is_active, created_at DESC);
