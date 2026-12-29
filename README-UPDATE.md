# PSS Mat Shop — Updated build

## Before deploying
1. Download a manual backup of the existing Supabase database (Dashboard → Database → Backups) and keep the existing website ZIP.
2. Open Supabase SQL Editor and run `sql/000_inspect.sql` one statement at a time. The uploaded project did not include the original create-table schema, so the upgrade SQL below is intentionally additive and does not drop/recreate existing tables.
3. Open `sql/002_full_upgrade.sql` and replace `OWNER_EMAIL_HERE` with the exact email of the existing Supabase Auth account that should become the Owner. Run the whole file.
4. If `pg_cron` is available, run `sql/003_schedule_purge.sql` to schedule the daily 10-day purge. If it is unavailable, the automatic purge will NOT run until a supported scheduler is configured.
5. Deploy the contents of this folder to the GitHub Pages repository root and hard-refresh the browser.
6. Sign in as the Owner. In Admin Dashboard → Owner Settings, appoint other already-registered accounts as Admin and enable/disable automatic customer-data purge.
7. In Admin Dashboard → Invoice, set delivery and gate amounts and tick the corresponding checkboxes to include them in customer totals.
8. In Admin Dashboard → Products, select no more than four Featured Products.
9. In Admin Dashboard → Ads, add a valid HTTPS link for Google Maps, TikTok, or another website.

## Customer data and browser storage
- Cart, wishlist, and language preference are kept in the customer's browser localStorage; they are not uploaded to Supabase by this build.
- Checkout contact details are sent to Supabase only as part of the order because the shop needs them to fulfil the order. They are cleared after 10 days when automatic purge is enabled and the scheduled job runs.
- The purge anonymizes order customer fields (`user_id`, name, phone, address, notes, receipt path), deletes old notification rows, and deletes payment-receipt Storage objects older than 10 days. Product lines and totals remain as anonymized sales history.
- Supabase Auth login accounts and email addresses are NOT deleted. Deleting those would remove customer sign-in accounts. The purge also does not delete other third-party records or browser data.
- Owner can turn the automatic purge on or off in Owner Settings. The setting defaults to ON.

## Important limits / validation
- `002_full_upgrade.sql` is an upgrade for the schema used by the uploaded project, not a clean-install schema. A safe clean-install SQL requires the actual output of `000_inspect.sql` (tables, constraints, policies, triggers, functions, and buckets). Do not drop the current database and run this as a blank install.
- `003_schedule_purge.sql` is separate because pg_cron availability varies by Supabase project. Verify the job in `cron.job` after running it.
- Manual Backup downloads a JSON export from tables the signed-in admin can read. Keep it private; it may contain personal/order information before purge. Restore is not automated in this build.
- Admin appointment only works for an email that already has a Supabase Auth account. The Owner is bootstrapped in SQL using the email placeholder.
- Test in a staging project with two customers and two admin accounts before production.
