-- Private vault bucket; each user can only touch objects under their own user id folder.
insert into storage.buckets (id, name, public, file_size_limit)
values ('vault', 'vault', false, 20971520)
on conflict (id) do nothing;

create policy "vault own read" on storage.objects for select to authenticated
  using (bucket_id = 'vault' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vault own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'vault' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vault own update" on storage.objects for update to authenticated
  using (bucket_id = 'vault' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vault own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'vault' and (storage.foldername(name))[1] = (select auth.uid())::text);

alter table public.files add column error text;

-- one class per course code per student, so re-adding a syllabus updates it
create unique index classes_user_code on public.classes (user_id, lower(code)) where code is not null;
