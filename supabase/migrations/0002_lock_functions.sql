-- Keep helper functions out of the public API.
create schema if not exists private;
grant usage on schema private to authenticated;

alter function public.owns_class(uuid) set schema private;
revoke execute on function private.owns_class(uuid) from public, anon;
grant execute on function private.owns_class(uuid) to authenticated;

alter function public.handle_new_user() set schema private;
revoke execute on function private.handle_new_user() from public, anon, authenticated;
