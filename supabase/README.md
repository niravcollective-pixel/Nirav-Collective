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
