-- The tutor's index: every ready file split into passages that remember their page, kept in step by the database itself.
-- Class isn't copied here. Search reads it from the file, so moving a file changes what the tutor uses right away.
alter table public.chunks add column tsv tsvector generated always as (to_tsvector('english'::regconfig, content)) stored;
create index on public.chunks using gin (tsv);

create function private.index_file() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  parts text[]; marks int[]; page_no int; line text; piece text; buf text;
begin
  delete from public.chunks where file_id = new.id;
  if new.status <> 'ready' or coalesce(btrim(new.text), '') = '' then return new; end if;

  parts := regexp_split_to_array(new.text, '\[\[page \d+\]\]', 'i');
  marks := array(select (m)[1]::int from regexp_matches(new.text, '\[\[page (\d+)\]\]', 'gi') m);
  for i in 1 .. array_length(parts, 1) loop
    page_no := case when i = 1 then 1 else marks[i - 1] end;
    buf := '';
    foreach line in array regexp_split_to_array(parts[i], '\n') loop
      -- long paragraphs break at sentence ends
      foreach piece in array (case when length(line) > 700 then regexp_split_to_array(line, '(?<=[.!?])\s+') else array[line] end) loop
        if buf <> '' and length(buf) + length(piece) > 700 then
          insert into public.chunks (user_id, file_id, content, page) values (new.user_id, new.id, btrim(buf, E' \n\r\t'), page_no);
          buf := '';
        end if;
        if btrim(piece) <> '' then buf := buf || case when buf = '' then '' else E'\n' end || btrim(piece); end if;
      end loop;
    end loop;
    if buf <> '' then insert into public.chunks (user_id, file_id, content, page) values (new.user_id, new.id, buf, page_no); end if;
  end loop;
  return new;
end $$;
revoke execute on function private.index_file() from public, anon, authenticated;

create trigger index_file after insert or update of text, status on public.files
  for each row execute function private.index_file();

-- Only the index above writes passages, so nothing can be cited that isn't in a file
revoke insert, update, delete on public.chunks from anon, authenticated;

-- Best passages for a question, from the caller's own files (RLS), in one class or all of them
create function public.search_vault(q text, in_class uuid default null, max_rows int default 12)
returns table (passage_id uuid, file_id uuid, title text, doc_type text, page int, content text, score real)
language sql stable security invoker set search_path = '' as $$
  with want as (
    select to_tsquery('simple'::regconfig, string_agg('''' || replace(l, '''', '''''') || '''', ' | ')) as tq
    from unnest(tsvector_to_array(to_tsvector('english'::regconfig, left(q, 500)))) l
  )
  select c.id, f.id, f.title, f.doc_type, c.page, c.content,
         (ts_rank(c.tsv, want.tq, 1) + 0.3 * ts_rank(to_tsvector('english'::regconfig, f.title), want.tq))::real as score
  from want, public.chunks c join public.files f on f.id = c.file_id
  where want.tq is not null and f.status = 'ready' and c.tsv @@ want.tq
    and (in_class is null or f.class_id = in_class)
  order by score desc, c.page
  limit least(greatest(max_rows, 1), 40);
$$;
revoke execute on function public.search_vault(text, uuid, int) from public, anon;
grant execute on function public.search_vault(text, uuid, int) to authenticated;

update public.files set text = text where status = 'ready' and text is not null;
