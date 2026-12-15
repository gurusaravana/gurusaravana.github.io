-- =====================================================================
-- Self-paced courses: database setup for Supabase (run ONCE)
-- How: Supabase dashboard -> SQL Editor -> New query -> paste ALL of
-- this file -> Run.  It is safe to run again later (nothing is lost).
-- Guide: HOW-TO-ADD-TEACHING-CONTENT.md, section 33.
-- =====================================================================

-- 1. One row per learner per course. "data" holds the same progress the
--    browser keeps (best score, attempts, passed, dates for each unit).
--    The other columns are copies, so the teacher page can sort quickly.
create table if not exists public.mooc_progress (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course       text not null check (char_length(course) between 1 and 40),
  data         jsonb not null default '{}'::jsonb,
  name         text check (char_length(name) <= 80),
  email        text,
  score        int  check (score between 0 and 100),
  units_passed int  check (units_passed >= 0),
  final_best   int  check (final_best between 0 and 100),
  completed    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, course),
  check (pg_column_size(data) < 100000)
);

-- 2. Who is a teacher (can see every learner's row).
create table if not exists public.mooc_teachers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note    text
);

-- 3. The email column is always filled from the signed-in account, never
--    from what the page sends, and updated_at is set by the server.
create or replace function public.mooc_progress_stamp()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.email := (select u.email from auth.users u where u.id = new.user_id);
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists mooc_progress_stamp on public.mooc_progress;
create trigger mooc_progress_stamp before insert or update on public.mooc_progress
  for each row execute function public.mooc_progress_stamp();

-- 4. is_teacher(): true only for accounts listed in mooc_teachers.
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mooc_teachers t where t.user_id = auth.uid());
$$;

-- 5. Row-level security: learners see and change ONLY their own rows;
--    teachers can also read everyone's rows. Visitors who are not signed in
--    get nothing.
alter table public.mooc_progress enable row level security;
alter table public.mooc_teachers enable row level security;

drop policy if exists "own rows or teacher can read" on public.mooc_progress;
create policy "own rows or teacher can read" on public.mooc_progress
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_teacher()));

drop policy if exists "add own row" on public.mooc_progress;
create policy "add own row" on public.mooc_progress
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "change own row" on public.mooc_progress;
create policy "change own row" on public.mooc_progress
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "delete own row" on public.mooc_progress;
create policy "delete own row" on public.mooc_progress
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "see own teacher row" on public.mooc_teachers;
create policy "see own teacher row" on public.mooc_teachers
  for select to authenticated
  using (user_id = (select auth.uid()));

-- 6. Table permissions for the web page (row-level security above still applies).
revoke all on public.mooc_progress from anon;
revoke all on public.mooc_teachers from anon, authenticated;
grant select, insert, update, delete on public.mooc_progress to authenticated;
grant select on public.mooc_teachers to authenticated;
revoke execute on function public.is_teacher() from public, anon;
grant execute on function public.is_teacher() to authenticated;
revoke execute on function public.mooc_progress_stamp() from public, anon, authenticated;

-- 7. Next: sign in once on the course website, then run
--    supabase/make-me-teacher.sql (with your email) to become the teacher.
