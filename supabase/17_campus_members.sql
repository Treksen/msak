-- 17 · Campus members (member-facing directory)
-- Run after 16. Lets a confirmed member see others confirmed at their own institution.
-- Returns names, photos, course and year only — never phone or email, and no management.
-- A SECURITY DEFINER function (not a widened row policy) keeps contact columns out of reach.

create or replace function public.institution_members()
returns table (
  id uuid,
  full_name text,
  photo_path text,
  course text,
  year_of_study smallint,
  expected_completion_year smallint,
  leader_level text,
  leader_position text
) language sql stable security definer set search_path = '' as $$
  select
    p.id,
    p.full_name,
    p.photo_path,
    p.course,
    p.year_of_study,
    p.expected_completion_year,
    r.level,
    r.position
  from public.profiles p
  left join lateral (
    select lr.level, lr.position
    from public.leader_roles lr
    where lr.user_id = p.id
      and lr.status = 'approved'
      and (lr.term_ends_on is null or lr.term_ends_on >= (now() at time zone 'Africa/Nairobi')::date)
    order by case lr.level when 'national' then 1 when 'regional' then 2 else 3 end
    limit 1
  ) r on true
  where p.verification = 'verified'
    and p.institution_id = public.my_institution_id()
    and public.i_am_verified()           -- only confirmed members may read the list
  order by p.full_name;
$$;

revoke all on function public.institution_members() from public;
grant execute on function public.institution_members() to authenticated;

notify pgrst, 'reload schema';
