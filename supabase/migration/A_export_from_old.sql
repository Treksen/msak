-- =============================================================================
-- A · EXPORT  —  run in the OLD Supabase project (SQL Editor)
-- =============================================================================
-- Produces ONE cell ("export") holding every member as JSON, including their
-- password hash, so they can sign in to the new portal with the same password.
--
-- The result contains phone numbers and password hashes: copy it straight into
-- script B in the NEW project. Don't email it, share it, or save it anywhere public.
-- Reading changes nothing in the old project.
-- =============================================================================

select json_agg(
  json_build_object(
    'id',                       u.id,
    'email',                    lower(btrim(u.email)),
    'password',                 u.encrypted_password,
    'email_confirmed_at',       u.email_confirmed_at,
    'created_at',               u.created_at,
    'full_name',                p.full_name,
    'gender',                   p.gender,
    'phone',                    p.phone,
    'institution',              p.institution,
    'course',                   p.course,
    'admission_year',           p.admission_year,
    'year_of_study',            p.year_of_study,
    'expected_completion_year', p.expected_completion_year,
    'terms_accepted_at',        p.terms_accepted_at,
    'profile_created_at',       p.created_at,
    'leader_level',             case when p.membership_role = 'leader' then lower(btrim(p.leadership_level)) end,
    'leader_position',          case when p.membership_role = 'leader' then btrim(p.leadership_position) end
  )
  order by p.created_at
) as export,
count(*) as members
from auth.users u
join public.student_profiles p on p.id = u.id;
