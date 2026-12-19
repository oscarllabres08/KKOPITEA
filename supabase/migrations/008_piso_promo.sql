-- Piso drink promo: 50 slots. Run once in the Supabase SQL editor.

alter table public.orders
  add column if not exists piso_slots integer not null default 0;

alter table public.orders
  drop constraint if exists orders_piso_slots_check;

alter table public.orders
  add constraint orders_piso_slots_check
  check (piso_slots >= 0);

create table if not exists public.piso_promo (
  id integer primary key default 1 check (id = 1),
  slot_limit integer not null default 50 check (slot_limit > 0),
  slots_used integer not null default 0 check (slots_used >= 0)
);

insert into public.piso_promo (id, slot_limit, slots_used)
values (1, 50, 0)
on conflict (id) do nothing;

alter table public.piso_promo enable row level security;

drop policy if exists "piso promo view for team" on public.piso_promo;
create policy "piso promo view for team"
  on public.piso_promo for select to authenticated
  using (public.is_staff_or_above());

create or replace function public.piso_slots_left()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select greatest(slot_limit - slots_used, 0)
  from public.piso_promo
  where id = 1;
$$;

create or replace function public.claim_piso_slots(n integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining integer;
begin
  if not public.is_staff_or_above() then
    raise exception 'Not allowed';
  end if;
  if n is null or n < 1 then
    return public.piso_slots_left();
  end if;
  update public.piso_promo
     set slots_used = slots_used + n
   where id = 1
     and slots_used + n <= slot_limit;
  if not found then
    raise exception 'Not enough piso promo slots';
  end if;
  select slot_limit - slots_used into remaining
  from public.piso_promo
  where id = 1;
  return remaining;
end;
$$;

create or replace function public.release_piso_slots(n integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_staff_or_above() then
    raise exception 'Not allowed';
  end if;
  if n is null or n < 1 then
    return;
  end if;
  update public.piso_promo
     set slots_used = greatest(slots_used - n, 0)
   where id = 1;
end;
$$;

grant execute on function public.piso_slots_left() to authenticated;
grant execute on function public.claim_piso_slots(integer) to authenticated;
grant execute on function public.release_piso_slots(integer) to authenticated;
