-- Row-level security checks. Run inside a transaction that is rolled back.
-- Works with `supabase test db`-style runners or via execute_sql.
begin;

insert into auth.users (id, email, instance_id, aud, role)
values ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
       ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

-- profile rows are created by trigger
do $$ begin
  if (select count(*) from public.profiles where id in ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000b')) <> 2 then
    raise exception 'FAIL: profiles not created by trigger';
  end if;
end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

do $$ begin
  if (select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000b') <> 0 then
    raise exception 'FAIL: user A can read user B profile';
  end if;
  if (select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000a') <> 1 then
    raise exception 'FAIL: user A cannot read own profile';
  end if;
end $$;

do $$ begin
  begin
    update public.profiles set plan = 'pro' where id = '00000000-0000-0000-0000-00000000000a';
    raise exception 'FAIL: user A could set own plan';
  exception when insufficient_privilege then null;
  end;
end $$;

do $$ begin
  update public.profiles set name = 'A' where id = '00000000-0000-0000-0000-00000000000a';
  if not found then raise exception 'FAIL: user A cannot update own name'; end if;
end $$;

do $$ begin
  begin
    insert into public.classes (user_id, code, name) values ('00000000-0000-0000-0000-00000000000b', 'X 1', 'Spoof');
    raise exception 'FAIL: user A inserted a class for user B';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;

do $$
declare cid uuid;
begin
  insert into public.classes (user_id, code, name) values ('00000000-0000-0000-0000-00000000000a', 'PLS 1', 'Mine') returning id into cid;
  if cid is null then raise exception 'FAIL: user A cannot insert own class'; end if;
  insert into public.files (user_id, class_id, title) values ('00000000-0000-0000-0000-00000000000a', cid, 'Syllabus');
end $$;

select 'ALL RLS CHECKS PASSED' as result;
rollback;
