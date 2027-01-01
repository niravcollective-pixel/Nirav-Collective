-- Reversible order archive for the NIRAV admin dashboard.
-- Keep order, customer and Razorpay transaction records intact.
alter table public.orders add column if not exists archived_at timestamptz;
