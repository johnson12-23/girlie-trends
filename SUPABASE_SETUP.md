# Supabase Checkout Setup

Use these steps to make cart checkout save orders successfully.

## 1) Set environment variables

Update `.env.local` with your real project values:

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

## 2) Create the `orders` table

Open Supabase SQL Editor and run:

- `supabase/orders.sql`

This creates:

- `public.orders`
- `order_code` reference for each order
- Row level security (RLS)
- Insert policy for `anon` and `authenticated`

If you already ran an older version of the SQL, run `supabase/orders.sql` again.
The script is idempotent and will apply missing columns/indexes safely.

## 3) Verify checkout

1. Start app: `npm run dev`
2. Go to `/shop` and add items.
3. Open `/cart` and fill name, email, address.
4. Click `Proceed to Checkout`.
5. Check Supabase table editor for inserted row in `orders` including `order_code`.

## Notes

- Checkout will show a clear message if Supabase env values are missing.
- The current flow stores cart items in local storage and sends them to Supabase as JSON.
