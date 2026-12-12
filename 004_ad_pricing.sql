-- Kurdistan patente: configurable image/video advertisement prices.
-- Run after setup_kpatente_vip.sql and 002_analytics_and_admin.sql.

create table if not exists public.kp_ad_pricing (
  media_type text not null check (media_type in ('image','video')),
  days integer not null check (days in (7,30)),
  price_eur numeric(10,2) not null default 0 check (price_eur >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  primary key (media_type, days)
);

alter table public.kp_ad_pricing enable row level security;
drop policy if exists "Public can read ad prices" on public.kp_ad_pricing;
drop policy if exists "Admins can read ad prices" on public.kp_ad_pricing;
create policy "Admins can read ad prices" on public.kp_ad_pricing
  for select to authenticated using (public.kp_is_admin());
drop policy if exists "Admins manage ad prices" on public.kp_ad_pricing;
create policy "Admins manage ad prices" on public.kp_ad_pricing
  for all to authenticated using (public.kp_is_admin())
  with check (public.kp_is_admin());

revoke select on public.kp_ad_pricing from anon;
grant select on public.kp_ad_pricing to authenticated;
grant insert, update, delete on public.kp_ad_pricing to authenticated;

insert into public.kp_ad_pricing(media_type, days, price_eur) values
  ('image', 7, 10.00), ('image', 30, 30.00),
  ('video', 7, 20.00), ('video', 30, 60.00)
on conflict (media_type, days) do nothing;
