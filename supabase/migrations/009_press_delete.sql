-- Press desk may delete pieces inside their scope: drafts and review items for
-- any desk member, published pieces only for editors. Staff keep press_staff_all.
drop policy if exists press_desk_delete on public.press_articles;
create policy press_desk_delete on public.press_articles
  for delete to authenticated
  using (
    public.press_desk_scope(event_id, committee_id, false)
    and (status in ('draft','review') or public.press_desk_scope(event_id, committee_id, true))
  );
