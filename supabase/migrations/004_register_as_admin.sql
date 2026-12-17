-- Every account that registers in the admin is an administrator,
-- with the same access as a manager: menu, photos, sales, and expenses.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'admin')
  on conflict (id) do nothing;
  return new;
end; $$;

alter table public.profiles alter column role set default 'admin';

alter table public.profiles disable trigger protect_profile_role_kkopi;

update public.profiles
set role = 'admin'
where role = 'staff';

alter table public.profiles enable trigger protect_profile_role_kkopi;
