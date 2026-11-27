-- Make an existing account an admin.
-- 1. Sign up in the app with the admin email first.
-- 2. Replace the email below, then run this in Supabase Dashboard -> SQL Editor.
--    (The SQL editor runs without a signed-in user, so the role guard allows it.)

update public.profiles
   set role = 'admin'
 where email = 'REPLACE_WITH_ADMIN_EMAIL'
returning id, email, role;
