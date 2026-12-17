# NIRAV Supabase setup

Target project: `xhvysxresmuieycmzdcc`  
URL: https://xhvysxresmuieycmzdcc.supabase.co

## 1. Configure Vercel

Add these environment variables to the NIRAV Vercel project (Production, Preview and Development):

- `NEXT_PUBLIC_SUPABASE_URL=https://xhvysxresmuieycmzdcc.supabase.co`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...` (copy the publishable key from Supabase Project Settings → API Keys)

Never place a Supabase secret/service-role key in a `NEXT_PUBLIC_*` variable or in browser code.

## 2. Create the store tables and image bucket

Open the Supabase SQL Editor for the target project and run the complete `supabase/setup.sql` file in this repository. It creates product, category and homepage-section tables, public read policies, admin-only write policies, and the public `nirav-media` image bucket.

## 3. Grant the store owner admin access

Create the store owner's account from the website's `/account` page (or create the user in Supabase Authentication). Then run this statement in the SQL Editor, replacing the email with the exact owner account email:

```sql
UPDATE auth.users
SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
WHERE email = 'OWNER_EMAIL';
```

Sign out and sign back in after changing app metadata so the new role is included in the JWT. The admin portal is at `/admin`.

## 4. Verify

- Open the storefront and check that products and categories load from Supabase.
- Sign in to `/admin` with the owner account.
- Add a test product and upload a product image.
- Confirm the new product appears on the public storefront.

## Current payment and order workflow

The checkout page currently sends a guest order summary to the NIRAV WhatsApp number for manual confirmation. Razorpay online payment and automated WhatsApp notifications are not enabled yet; they require the merchant's Razorpay credentials and WhatsApp Cloud API configuration. Do not add secret credentials to GitHub.


## 5. Product gallery

The product table uses an `images text[]` field for up to four product gallery URLs. The admin product form uploads up to four JPEG, PNG or WebP files to the `nirav-media` bucket. The first image is the product-card cover image. Product detail pages use the stored gallery in the order uploaded.

If this database was created before the gallery update, run the latest `supabase/setup.sql` again; it includes an idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS images` migration.

## 6. Payment gateway rollout plan (Razorpay)

The current checkout remains a WhatsApp order-confirmation flow. To turn on online payments safely:

1. The merchant creates a Razorpay account and completes account/KYC activation.
2. Add the Razorpay Key ID and Key Secret as server-only Vercel environment variables (never `NEXT_PUBLIC_*`, never GitHub).
3. Create a server-side Next.js route that calculates the cart total from trusted product records and creates a Razorpay Order. Never trust a total supplied by the browser.
4. Load Razorpay Checkout on the client using the returned order ID.
5. Verify the payment signature on the server using the secret key.
6. Add a webhook endpoint and verify its webhook signature. Use webhook events as the source of truth for payment status; do not mark an order paid from the browser callback alone.
7. Persist orders and line items in Supabase with RLS, inventory checks, idempotency and clear pending/paid/failed/refunded states.
8. Test success, failure, cancellation, duplicate webhook and refund cases in Razorpay Test Mode before switching to Live Mode.

No Razorpay credentials have been supplied, so the live payment flow is intentionally not enabled yet.
