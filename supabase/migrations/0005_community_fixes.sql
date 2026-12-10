-- Fixes for 0004.
-- 1. A creator must see their own mixtape straight away (INSERT ... RETURNING runs the select
--    policy before the new row is visible to helper functions).
drop policy if exists "mixtapes: view" on public.mixtapes;
create policy "mixtapes: view" on public.mixtapes for select to authenticated
  using (creator_id = auth.uid() or public.can_see_mixtape(id, auth.uid()));

-- 2. Helper functions only answer for the signed-in member, so nobody can call them through
--    the API to probe other people's relationships. (Policies always pass auth.uid().)
create or replace function public.can_send_to(uid uuid, other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select uid = auth.uid() and uid <> other and not public.is_blocked(uid, other) and (
    exists (select 1 from public.matches m where m.user_id = uid and m.other_id = other)
    or exists (
      select 1 from public.connections c
      where c.status = 'accepted'
        and ((c.requester_id = uid and c.addressee_id = other) or (c.requester_id = other and c.addressee_id = uid))
    )
  );
$$;

create or replace function public.owns_mixtape(mid uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select uid = auth.uid() and exists (select 1 from public.mixtapes m where m.id = mid and m.creator_id = uid);
$$;

create or replace function public.can_see_mixtape(mid uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select uid = auth.uid() and (
    exists (select 1 from public.mixtapes m where m.id = mid and m.creator_id = uid)
    or exists (
      select 1 from public.mixtape_recipients r join public.mixtapes m on m.id = r.mixtape_id
      where r.mixtape_id = mid and not public.is_blocked(uid, m.creator_id)
        and (r.recipient_id = uid or (r.saved and public.can_view_profile(uid, r.recipient_id)))
    )
  );
$$;

create or replace function public.is_admin(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select uid = auth.uid() and coalesce((select p.is_admin from public.profiles p where p.id = uid), false);
$$;
