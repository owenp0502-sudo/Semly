-- Vault filing: a class the AI thinks fits (one tap to accept) and the document's own date.
alter table public.files add column suggested_class_id uuid references public.classes on delete set null;
alter table public.files add column file_date date;
create index on public.files (user_id, folder);
