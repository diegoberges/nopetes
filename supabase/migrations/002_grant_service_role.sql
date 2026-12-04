-- Grant explicit table privileges to service_role (keeps anon/authenticated locked out)
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.users to service_role;
grant select, insert, update, delete on table public.plans to service_role;
grant select, insert, update, delete on table public.plan_tracks to service_role;
