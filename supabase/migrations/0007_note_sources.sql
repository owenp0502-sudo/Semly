-- Which files a study note's evidence came from: { "A": file id, "B": file id, ... }
alter table public.note_versions add column sources jsonb not null default '{}';
