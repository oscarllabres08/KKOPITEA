# Supabase database files

Editable SQL files for the KKOPOTIEA management system.

- `migrations/001_kkopitea_management.sql` — initial schema, roles, products/add-ons, POS orders, expenses, indexes, and RLS policies.
- `migrations/002_menu_products.sql` — menu seed, Choco Series, cup size, jumbo add-on, and product photo storage. Run this once in the SQL editor after 001.
- `migrations/003_order_service_cash.sql` — dine-in or takeout, and cash received, on each sale. Run this once in the SQL editor after 002.
- `migrations/005_22oz_beverages.sql` — 22oz copies of the 16oz drinks, priced ₱10 higher. Skips Ube Series and Frappe. Run this once in the SQL editor.
- `kkopitea-supabase-setup.sql` — standalone setup SQL copy for convenient review/editing.

## Future upgrades
1. Do not overwrite a migration that has already been applied.
2. Add a new numbered file, e.g. `migrations/002_add_inventory_movements.sql`.
3. Put only the incremental changes in that file (`ALTER TABLE`, new tables, indexes, policies, etc.).
4. Commit the SQL files to Git so database changes stay version-controlled.
5. Test changes in a development Supabase project before production.

Supabase migration guide:
https://supabase.com/docs/guides/deployment/database-migrations

Use only the anon/publishable key in frontend code. Never expose the service-role key.
