-- =====================================================================
-- Make yourself the teacher (run AFTER setup.sql, and AFTER you have
-- signed in once on the course website so that your account exists).
-- 1. Supabase -> Authentication -> Users: check that the row with your
--    email is you (there should be only one row with that email).
-- 2. Change the email on the line below to yours.
-- 3. SQL Editor -> New query -> paste this whole file -> Run.
--    The result at the bottom should list your email. If it is empty,
--    sign in on the website first, then run this again.
-- =====================================================================
insert into public.mooc_teachers (user_id, note)
select id, email from auth.users where lower(email) = lower('your.email@gmail.com')
on conflict (user_id) do nothing;

select t.user_id, u.email as teacher_email
from public.mooc_teachers t join auth.users u on u.id = t.user_id;

-- To remove a teacher later:
-- delete from public.mooc_teachers where user_id = (select id from auth.users where email = 'old.email@gmail.com');
