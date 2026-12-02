-- Native registration + allotment workflow.
-- Mirrors src/types/database.ts. Keep both in sync.

-- ---------------------------------------------------------------------
-- Events: per-flow switches (registration_open stays the public CTA flag)
-- ---------------------------------------------------------------------
alter table public.events
  add column if not exists enable_native_reg boolean not null default false,
  add column if not exists enable_eb_apps    boolean not null default false;

-- ---------------------------------------------------------------------
-- Delegate applications: ordered committee choices + 'allotted' status
-- ---------------------------------------------------------------------
-- committee_preferences[1..3] are the 1st/2nd/3rd choices (committee ids).
-- committee_id mirrors the 1st choice until an allotment moves it.
alter table public.delegate_applications
  add column if not exists committee_preferences uuid[] not null default '{}'
    check (cardinality(committee_preferences) <= 3);

alter table public.delegate_applications
  drop constraint if exists delegate_applications_status_check;
alter table public.delegate_applications
  add constraint delegate_applications_status_check check (
    status in ('pending','shortlisted','accepted','waitlisted','rejected','allotted')
  );

-- ---------------------------------------------------------------------
-- Public insert policies: gated by the new per-flow switches
-- ---------------------------------------------------------------------
drop policy if exists delegate_apps_public_insert on public.delegate_applications;
create policy delegate_apps_public_insert on public.delegate_applications
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and allocated_portfolio is null
    and internal_notes is null
    and exists (
      select 1 from public.events e
      where e.id = event_id and e.status <> 'draft' and e.enable_native_reg
    )
  );

drop policy if exists eb_apps_public_insert on public.eb_applications;
create policy eb_apps_public_insert on public.eb_applications
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and internal_notes is null
    and exists (
      select 1 from public.events e
      where e.id = event_id and e.status <> 'draft' and e.enable_eb_apps
    )
  );

-- ---------------------------------------------------------------------
-- confirm_allotment: atomic allotment of one portfolio to one delegate.
--
-- Portfolios live in committee_portfolios.portfolios (jsonb array of
-- { name, status: open|allocated|confirmed, allocated_to, ... }). The
-- committee row is locked FOR UPDATE, so two admins racing for the same
-- portfolio serialize: the loser sees it as no longer open and gets
-- 'portfolio_unavailable'. SECURITY INVOKER: RLS still applies, so only
-- staff of the event can complete both updates; any failure rolls back both.
-- ---------------------------------------------------------------------
create or replace function public.confirm_allotment(
  p_event_id       uuid,
  p_application_id uuid,
  p_committee_id   uuid,
  p_portfolio_name text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_committee public.committee_portfolios%rowtype;
  v_app       public.delegate_applications%rowtype;
  v_ord       bigint;
  v_updated   jsonb;
begin
  select * into v_committee
  from public.committee_portfolios
  where id = p_committee_id and event_id = p_event_id
  for update;
  if not found then
    raise exception 'committee_not_found';
  end if;

  select * into v_app
  from public.delegate_applications
  where id = p_application_id and event_id = p_event_id
  for update;
  if not found then
    raise exception 'application_not_found';
  end if;
  if v_app.status = 'allotted' then
    raise exception 'already_allotted';
  end if;
  if v_app.status = 'rejected' then
    raise exception 'application_rejected';
  end if;

  select min(e.ord) into v_ord
  from jsonb_array_elements(v_committee.portfolios) with ordinality as e(elem, ord)
  where e.elem ->> 'name' = p_portfolio_name
    and coalesce(e.elem ->> 'status', 'open') = 'open';
  if v_ord is null then
    raise exception 'portfolio_unavailable';
  end if;

  select jsonb_agg(
           case when e.ord = v_ord
             then e.elem || jsonb_build_object(
                    'status', 'confirmed',
                    'allocated_to', v_app.full_name,
                    'allocated_application_id', v_app.id)
             else e.elem
           end
           order by e.ord)
  into v_updated
  from jsonb_array_elements(v_committee.portfolios) with ordinality as e(elem, ord);

  update public.committee_portfolios
  set portfolios = v_updated
  where id = p_committee_id;
  if not found then
    raise exception 'forbidden';
  end if;

  update public.delegate_applications
  set status = 'allotted',
      allocated_portfolio = p_portfolio_name,
      committee_id = p_committee_id
  where id = p_application_id;
  if not found then
    raise exception 'forbidden';
  end if;

  return jsonb_build_object(
    'full_name', v_app.full_name,
    'email', v_app.email,
    'committee_id', v_committee.id,
    'committee_name', v_committee.name,
    'committee_slug', v_committee.slug,
    'portfolio_name', p_portfolio_name
  );
end;
$$;

revoke all on function public.confirm_allotment(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.confirm_allotment(uuid, uuid, uuid, text) to authenticated;
