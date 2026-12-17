# KKŌPĪ.Tea — Public Website + Business Management Suite

React + Vite application. The public-facing website remains at `/`; the management application is served at `/admin`.

## 1. Install and run

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` for the public website and `http://localhost:5173/admin` for management.

## 2. Configure Supabase

1. Create a Supabase project.
2. Copy the Project URL and anon/publishable key from Project Settings → API.
3. Put them in `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
```

4. Open Supabase → SQL Editor and run `supabase/migrations/001_kkopitea_management.sql`.
5. Register your first account at `/admin`.
6. Confirm the email if email confirmation is enabled.
7. Promote the first account to admin by replacing the email in the final commented SQL statement in the migration and running it:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id and u.email = 'YOUR_ADMIN_EMAIL';
```

Registration creates a `staff` account by default. Never expose a service-role key in this frontend. Only the Supabase anon/publishable key belongs in `VITE_SUPABASE_ANON_KEY`; RLS protects database access.

## 3. Deploy to Vercel

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Project Settings → Environment Variables, then redeploy.
- `vercel.json` rewrites `/admin` and `/admin/*` to the Vite app entry so direct navigation works.

## Included modules

- Existing KKŌPĪ.Tea public website and its image assets
- `/admin` login and registration using Supabase Auth
- Dashboard overview
- POS with product selection, cart and completed sale records
- Inventory product create/edit/delete, Food/Beverage categories, beverage subcategories, Americano Hot/Iced choice, availability and add-on selection
- Sales & Analytics overview
- Expense recording and listing
- Dark mode preference
- SQL schema, seed add-ons, profile roles and Row Level Security policies

## Notes / current scope

The initial POS records orders and line items, and the inventory module stores product menu data. Ingredient-level stock deduction, recipe costing, supplier purchasing, payroll, receipt printing and multi-branch support are not included in this first version. Beverage add-ons are selectable in POS and saved as a snapshot on each order item.
