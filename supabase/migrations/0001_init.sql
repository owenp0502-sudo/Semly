-- Semly v1 schema. Every user-owned row carries user_id; RLS limits each user to their own rows.
create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;

-- profiles ------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  school text,
  year text,
  major text,
  goals text[] not null default '{}',
  struggles text[] not null default '{}',
  work_hours text check (work_hours in ('none','lt10','10to20','20plus')),
  reminder_lead text not null default 'few_days' check (reminder_lead in ('day','few_days','week')),
  notify_email boolean not null default true,
  notify_push boolean not null default false,
  onboarded_at timestamptz,
  timezone text,
  plan text not null default 'free' check (plan in ('free','pro')),
  stripe_customer_id text,
  calendar_token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name, school, year, major, goals, struggles, work_hours, reminder_lead,
              notify_email, notify_push, onboarded_at, timezone) on public.profiles to authenticated;

-- classes and their children -------------------------------------------------
create table public.terms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  term_id uuid references public.terms on delete set null,
  code text,
  name text not null,
  meeting_info text,
  professor jsonb,
  grade_target text,
  created_at timestamptz not null default now()
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid references public.classes on delete set null,
  folder text not null default 'unsorted' check (folder in ('syllabus','lectures','notes','assignments','unsorted')),
  title text not null,
  doc_type text,
  storage_path text,
  mime text,
  text text,
  topics text[] not null default '{}',
  status text not null default 'processing' check (status in ('processing','ready','failed')),
  created_at timestamptz not null default now()
);

create table public.grade_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid not null references public.classes on delete cascade,
  name text not null,
  weight numeric not null check (weight >= 0 and weight <= 100)
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid not null references public.classes on delete cascade,
  title text not null,
  type text,
  due_at timestamptz,
  week int,
  weight numeric,
  source_file_id uuid references public.files on delete set null,
  needs_confirmation boolean not null default false,
  status text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now()
);

create table public.policies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid not null references public.classes on delete cascade,
  kind text not null,
  text text not null,
  source_file_id uuid references public.files on delete set null
);

create table public.chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  file_id uuid not null references public.files on delete cascade,
  class_id uuid references public.classes on delete set null,
  content text not null,
  embedding extensions.vector(768),
  page int
);

create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  item_id uuid not null references public.items on delete cascade,
  field text not null,
  old_value text,
  new_value text not null,
  source_file_id uuid references public.files on delete set null,
  status text not null default 'pending' check (status in ('pending','accepted','dismissed')),
  created_at timestamptz not null default now()
);

create table public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid not null references public.classes on delete cascade,
  category_id uuid references public.grade_categories on delete set null,
  item_id uuid references public.items on delete set null,
  earned numeric not null,
  possible numeric not null check (possible > 0)
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid references public.classes on delete set null,
  role text not null check (role in ('user','assistant')),
  content text not null,
  sources jsonb,
  created_at timestamptz not null default now()
);

create table public.tutor_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid not null references public.classes on delete cascade,
  scope jsonb,
  created_at timestamptz not null default now()
);

create table public.tutor_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  session_id uuid not null references public.tutor_sessions on delete cascade,
  question jsonb not null,
  answer text,
  correct boolean,
  topic text,
  created_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  endpoint text not null unique,
  keys jsonb not null,
  created_at timestamptz not null default now()
);

create table public.usage (
  user_id uuid not null references auth.users on delete cascade,
  month date not null,
  chat_count int not null default 0,
  primary key (user_id, month)
);

-- indexes on foreign keys used for filtering
create index on public.classes (user_id);
create index on public.files (user_id, class_id);
create index on public.items (class_id, due_at);
create index on public.chunks (file_id);
create index on public.chunks (user_id, class_id);
create index on public.chat_messages (user_id, created_at);

-- RLS: owner-only access; rows that point at a class must point at the owner's class
create function public.owns_class(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select cid is null or exists (select 1 from public.classes c where c.id = cid and c.user_id = (select auth.uid()));
$$;

do $$
declare t text;
begin
  foreach t in array array['terms','classes','files','grade_categories','items','policies','chunks',
                           'suggestions','scores','chat_messages','tutor_sessions','tutor_answers','push_subscriptions']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows read" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "own rows delete" on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;

  -- tables without class_id
  foreach t in array array['terms','classes','push_subscriptions','tutor_answers','suggestions'] loop
    execute format('create policy "own rows insert" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "own rows update" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;

  -- tables with class_id
  foreach t in array array['files','grade_categories','items','policies','chunks','scores','chat_messages','tutor_sessions'] loop
    execute format('create policy "own rows insert" on public.%I for insert to authenticated with check (user_id = (select auth.uid()) and public.owns_class(class_id))', t);
    execute format('create policy "own rows update" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.owns_class(class_id))', t);
  end loop;
end $$;

-- usage is written only by server functions; users can read their own counter
alter table public.usage enable row level security;
create policy "own usage read" on public.usage for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.usage from anon, authenticated;
