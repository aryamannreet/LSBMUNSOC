-- Live conference operations: crisis update kinds, press kinds, and
-- committee-scoped press desk writes.
-- Mirrors src/types/database.ts. Keep both in sync.

-- ---------------------------------------------------------------------
-- Crisis updates: editorial kind (PUBLIC BRIEFING / BREAKING INTEL / DIRECTIVE OUTCOME)
-- ---------------------------------------------------------------------
alter table public.crisis_updates
  add column if not exists kind text not null default 'public_briefing'
    check (kind in ('public_briefing','breaking_intel','directive_outcome'));

-- ---------------------------------------------------------------------
-- Press articles: article vs caricature
-- ---------------------------------------------------------------------
alter table public.press_articles
  add column if not exists kind text not null default 'article'
    check (kind in ('article','caricature'));

-- ---------------------------------------------------------------------
-- Press desk scoping: an ipc_press user may only touch articles for
-- committees they are assigned to via ipc_assignments (committee_id null on
-- the assignment = every committee in that event). Only assignments with
-- role 'editor' may set status = 'published'.
-- ---------------------------------------------------------------------
create or replace function public.press_desk_scope(eid uuid, cid uuid, editor_only boolean)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.has_event_role('ipc_press', eid)
    and exists (
      select 1 from public.ipc_assignments a
      where a.user_id = (select auth.uid())
        and a.event_id = eid
        and a.status <> 'released'
        and (a.committee_id is null or a.committee_id = cid)
        and (not editor_only or a.role = 'editor')
    );
$$;

revoke all on function public.press_desk_scope(uuid, uuid, boolean) from public;
grant execute on function public.press_desk_scope(uuid, uuid, boolean) to authenticated;

drop policy if exists press_desk_read on public.press_articles;
drop policy if exists press_desk_insert on public.press_articles;
drop policy if exists press_desk_update on public.press_articles;

create policy press_desk_read on public.press_articles
  for select to authenticated
  using (public.press_desk_scope(event_id, committee_id, false));

create policy press_desk_insert on public.press_articles
  for insert to authenticated
  with check (
    public.press_desk_scope(event_id, committee_id, false)
    and (status in ('draft','review') or public.press_desk_scope(event_id, committee_id, true))
  );

create policy press_desk_update on public.press_articles
  for update to authenticated
  using (
    public.press_desk_scope(event_id, committee_id, false)
    and (status in ('draft','review') or public.press_desk_scope(event_id, committee_id, true))
  )
  with check (
    public.press_desk_scope(event_id, committee_id, false)
    and (status in ('draft','review') or public.press_desk_scope(event_id, committee_id, true))
  );
