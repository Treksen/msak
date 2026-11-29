-- 18 · National leaders approve everything (like the admin)
-- Run after 17. Active national leaders can now:
--   • confirm any member (nationwide),
--   • approve or decline leader requests and renewals at every level (campus, regional, national),
--   • confirm past-leadership entries at every level.
-- Admin-only tools (editing/deleting records, hiding, changing emails, removing accounts) stay with admins.
-- Nobody can approve their own request.

create or replace function public.can_verify_member(p_institution_id bigint)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin()
    or public.has_role('national')
    or public.has_role('regional', public.institution_association_id(p_institution_id))
    or public.has_role('institutional', null, p_institution_id);
$$;

create or replace function public.can_review_past_role(p_level text, p_association_id smallint, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_user is distinct from auth.uid() and (
    public.is_admin()
    or public.has_role('national')
    or (p_level in ('institutional', 'regional') and public.has_role('regional', p_association_id))
  );
$$;

create or replace function public.review_leader_role(p_role_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  r public.leader_roles;
begin
  select * into r from public.leader_roles where id = p_role_id for update;
  if not found or not (r.status = 'pending' or (r.status = 'approved' and r.renewal_requested_at is not null)) then
    raise exception 'That request is no longer waiting.' using errcode = 'P0002';
  end if;
  if r.user_id = v_uid then
    raise exception 'You cannot review your own request.' using errcode = '42501';
  end if;
  if not (public.is_admin() or public.has_role('national')
          or (r.level = 'institutional' and public.has_role('regional', r.association_id))) then
    raise exception 'You are not allowed to review this request.' using errcode = '42501';
  end if;

  if r.status = 'pending' then
    update public.leader_roles
       set status = case when p_approve then 'approved' else 'rejected' end,
           term_ends_on = case when p_approve then public.academic_year_end(public.kenya_today() + 30) else null end,
           reviewed_by = v_uid, reviewed_at = now(),
           review_note = nullif(btrim(coalesce(p_note, '')), '')
     where id = p_role_id;
    if p_approve then
      update public.profiles
         set verification = 'verified', verified_by = v_uid, verified_at = now(), verification_note = null
       where id = r.user_id and verification <> 'verified';
    end if;
  else
    -- Renewal: approving extends the term to the next 31 August; declining leaves it to run out.
    update public.leader_roles
       set term_ends_on = case when p_approve
                               then public.academic_year_end(greatest(public.kenya_today(), coalesce(term_ends_on, public.kenya_today()) + 1))
                               else term_ends_on end,
           renewal_requested_at = null,
           reviewed_by = v_uid, reviewed_at = now(),
           review_note = nullif(btrim(coalesce(p_note, '')), '')
     where id = p_role_id;
  end if;
end;
$$;

drop policy if exists "Read leader roles in scope" on public.leader_roles;
create policy "Read leader roles in scope" on public.leader_roles for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin()
    or public.has_role('national')
    or (level = 'institutional' and public.has_role('regional', association_id))
  );

notify pgrst, 'reload schema';
