-- Three plans (Free, Plus, Pro), and which paid plan a student picked before checkout opens.
alter table public.profiles drop constraint profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('free','plus','pro'));
alter table public.profiles add column plan_interest text check (plan_interest in ('plus','pro'));
grant update (plan_interest) on public.profiles to authenticated;
