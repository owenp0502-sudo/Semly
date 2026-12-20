-- AI-organized versions of notes. One per file; the original file is never changed.
create table public.note_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  file_id uuid not null unique references public.files on delete cascade,
  title text not null,
  sections jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.note_versions enable row level security;
create policy "own rows read" on public.note_versions for select to authenticated using (user_id = (select auth.uid()));
create policy "own rows delete" on public.note_versions for delete to authenticated using (user_id = (select auth.uid()));
create index on public.note_versions (user_id);

alter table public.profiles add column auto_organize boolean not null default false;
grant update (auto_organize) on public.profiles to authenticated;
