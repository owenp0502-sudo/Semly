-- Students can choose where a file is stored, including in folders they name themselves.
-- sorted_by = 'student' means scans must leave the class and folder alone.
alter table public.files add column sorted_by text not null default 'semly' check (sorted_by in ('semly','student'));
alter table public.files drop constraint files_folder_check;
alter table public.files add constraint files_folder_check check (char_length(btrim(folder)) between 1 and 40);
