-- The store owner is created as staff. Storage only allowed managers, so photo
-- uploads returned 400. Promote the account when nobody is an admin yet, and
-- let any signed-in teammate store product photos.

-- The SQL editor has no signed-in user, so the role trigger would block this.
alter table public.profiles disable trigger protect_profile_role_kkopi;

update public.profiles
set role = 'admin'
where role = 'staff'
  and not exists (
    select 1 from public.profiles where role in ('admin', 'manager')
  );

alter table public.profiles enable trigger protect_profile_role_kkopi;

drop policy if exists "team uploads product images" on storage.objects;
create policy "team uploads product images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'product-images' and auth.role() = 'authenticated');

drop policy if exists "team updates product images" on storage.objects;
create policy "team updates product images"
on storage.objects for update
to authenticated
using (bucket_id = 'product-images' and auth.role() = 'authenticated')
with check (bucket_id = 'product-images' and auth.role() = 'authenticated');

drop policy if exists "team deletes product images" on storage.objects;
create policy "team deletes product images"
on storage.objects for delete
to authenticated
using (bucket_id = 'product-images' and auth.role() = 'authenticated');
