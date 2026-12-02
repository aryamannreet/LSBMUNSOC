-- ---------------------------------------------------------------------
-- Chairs / crisis directors may only change live-ops columns.
--
-- The committees_runner_update policy lets an assigned chair or crisis
-- director UPDATE their committee row, but RLS cannot limit which columns.
-- Without a guard they could reassign chair_user_id / crisis_director_user_id,
-- move the committee to another event, or rename it.
--
-- This trigger lets non-staff callers change only `portfolios` (allocations)
-- and `live_status`. Super admins, event editors, and callers with no JWT
-- user (service role, SQL editor) are unaffected. confirm_allotment is
-- SECURITY INVOKER and staff-only, so it passes the staff check.
-- ---------------------------------------------------------------------
create or replace function public.guard_committee_runner_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null
     or public.is_super_admin()
     or public.has_event_role('event_editor', old.event_id) then
    return new;
  end if;

  if new.id                      is distinct from old.id
     or new.event_id             is distinct from old.event_id
     or new.slug                 is distinct from old.slug
     or new.name                 is distinct from old.name
     or new.abbreviation         is distinct from old.abbreviation
     or new.kind                 is distinct from old.kind
     or new.agenda               is distinct from old.agenda
     or new.description          is distinct from old.description
     or new.capacity             is distinct from old.capacity
     or new.chair_user_id        is distinct from old.chair_user_id
     or new.crisis_director_user_id is distinct from old.crisis_director_user_id
     or new.sort_order           is distinct from old.sort_order
     or new.created_at           is distinct from old.created_at then
    raise exception 'committee_runner_forbidden_columns'
      using errcode = '42501',
            hint = 'Chairs and crisis directors may only update portfolios and live_status.';
  end if;

  return new;
end;
$$;

-- `updated_at` is deliberately not compared: set_updated_at maintains it.
drop trigger if exists committee_portfolios_runner_guard on public.committee_portfolios;
create trigger committee_portfolios_runner_guard
  before update on public.committee_portfolios
  for each row execute function public.guard_committee_runner_update();
