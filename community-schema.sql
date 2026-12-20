-- Run once in the Supabase SQL editor for this project.
create table if not exists public.chess_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  visible boolean not null default false,
  positions integer not null default 0 check (positions >= 0),
  attempts integer not null default 0 check (attempts >= 0),
  accuracy integer not null default 0 check (accuracy between 0 and 100),
  updated_at timestamptz not null default now()
);
alter table public.chess_profiles enable row level security;
revoke all on public.chess_profiles from anon, authenticated;
grant select, insert, update, delete on public.chess_profiles to authenticated;
drop policy if exists chess_profiles_read on public.chess_profiles;
create policy chess_profiles_read on public.chess_profiles for select to authenticated
  using (visible or id = (select auth.uid()));
drop policy if exists chess_profiles_insert on public.chess_profiles;
create policy chess_profiles_insert on public.chess_profiles for insert to authenticated
  with check (id = (select auth.uid()));
drop policy if exists chess_profiles_update on public.chess_profiles;
create policy chess_profiles_update on public.chess_profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
drop policy if exists chess_profiles_delete on public.chess_profiles;
create policy chess_profiles_delete on public.chess_profiles for delete to authenticated
  using (id = (select auth.uid()));
