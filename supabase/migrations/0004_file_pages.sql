-- Several photos of one document are stored as pages of a single file.
alter table public.files add column page_paths text[] not null default '{}';
