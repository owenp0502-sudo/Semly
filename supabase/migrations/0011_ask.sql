-- Ask: monthly question counter, and answers only the server can write.
create function public.take_question(uid uuid, lim int) returns int
language sql security definer set search_path = '' as $$
  insert into public.usage as u (user_id, month, chat_count)
  select uid, date_trunc('month', now())::date, 1 where lim > 0
  on conflict (user_id, month) do update set chat_count = u.chat_count + 1 where u.chat_count < lim
  returning lim - chat_count;
$$;
create function public.give_back_question(uid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.usage set chat_count = greatest(chat_count - 1, 0) where user_id = uid and month = date_trunc('month', now())::date;
$$;
revoke execute on function public.take_question(uuid, int), public.give_back_question(uuid) from public, anon, authenticated;
grant execute on function public.take_question(uuid, int), public.give_back_question(uuid) to service_role;

-- A saved answer is always one that passed the checks
revoke insert, update on public.chat_messages from anon, authenticated;
