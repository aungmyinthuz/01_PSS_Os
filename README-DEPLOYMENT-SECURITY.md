# PSS Mat Shop — Updated Package

## Files
- `index.html`, `css/`, `js/`, `images/`: website source.
- `sql/PSS_Mat_Shop_CONSOLIDATED.sql`: one consolidated in-place Supabase upgrade.
- `sql/PSS_Mat_Shop_VERIFY.sql`: post-upgrade checks.

## Apply the Supabase SQL
1. Back up the existing Supabase project/database first.
2. Confirm the existing schema matches the uploaded PSS Mat Shop project. This is an in-place upgrade, not a blank-project installer.
3. Run `sql/PSS_Mat_Shop_CONSOLIDATED.sql` once in Supabase SQL Editor. It bootstraps Owner UID `99e33529-f863-494f-bd30-a3085633722a` and verifies the Auth email is `zikeeking@gmail.com`.
4. Run `sql/PSS_Mat_Shop_VERIFY.sql`. Confirm the Owner row is `owner`, required RPCs are present, and RLS is enabled.
5. Hard refresh the website and sign out/in.

## Changes in this package
- Removed per-order Delivery Fee and Gate Fee controls from Admin Orders. Fees remain configured in Invoice Settings and are quoted centrally.
- Cart displays server-calculated subtotal, tax, discount, enabled delivery/gate fees, and total below the product list.
- Checkout no longer shows a receipt-preview step; the customer submits the order directly.
- Checkout total uses `quote_order` from Supabase; mobile payment shows the amount due and requires a receipt upload.
- Checkout/cart primary actions stay sticky at the bottom of the scrollable panel.
- Voucher uses `Name`, not `Bill To`, and displays payment method only (COD / mobile payment), without payment-received wording.

## Important privacy note
Cart and wishlist data are stored in the customer's browser. The 10-day purge anonymizes order contact fields and removes payment receipt references/files and old notifications when the scheduled job is active. Supabase Auth accounts and their login email addresses are not deleted by this purge. If complete deletion of Auth personal data is required, a separate account-deletion flow is needed.

## Validation
JavaScript files were syntax-checked with Node. The SQL has not been executed against your live Supabase project; run it on a backup/test project first and review any SQL Editor error before production use.
