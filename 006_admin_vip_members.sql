-- Kurdistan patente: secure admin VIP member list
-- Run after setup_kpatente_vip.sql, kp_vip_fix.sql and 002_analytics_and_admin.sql.

drop function if exists public.kp_admin_list_vip_members();

create function public.kp_admin_list_vip_members()
returns table (
  user_id uuid,
  email text,
  started_at timestamptz,
  expires_at timestamptz,
  is_lifetime boolean,
  days_left integer
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.kp_is_admin() then
    raise exception 'Admin access required';
  end if;

  return query
    select
      s.user_id,
      u.email::text,
      s.started_at,
      s.expires_at,
      coalesce(s.is_lifetime, false),
      case
        when coalesce(s.is_lifetime, false) then 0
        when s.expires_at is null or s.expires_at <= now() then 0
        else ceil(extract(epoch from (s.expires_at - now())) / 86400)::integer
      end
    from public.kp_vip_subscriptions s
    left join auth.users u on u.id = s.user_id
    order by s.started_at desc;
end;
$$;

revoke all on function public.kp_admin_list_vip_members() from public;
grant execute on function public.kp_admin_list_vip_members() to authenticated;
