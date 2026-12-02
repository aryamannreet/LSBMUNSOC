-- Admin-managed application forms. Each event can have any number of delegate
-- (registration + allotment) and Executive Board application forms, each with
-- its own title, intro, open/closed switch and optional extra questions.
-- Mirrors src/types/database.ts. Keep both in sync.
--
-- events.enable_native_reg / enable_eb_apps stay as derived flags ("at least one
-- open form of that kind"): the navbar and the public-insert RLS policies keep
-- using them, and the server actions keep them in sync.

create table if not exists public.application_forms (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events (id) on delete cascade,
  kind        text not null check (kind in ('delegate','eb')),
  slug        text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title       text not null,
  intro       text,
  is_open     boolean not null default true,
  -- [{ id, label, type: 'text'|'textarea'|'select', required, options? }]
  fields      jsonb not null default '[]'::jsonb,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (event_id, slug)
);

create index if not exists application_forms_event_idx on public.application_forms (event_id);

drop trigger if exists set_updated_at on public.application_forms;
create trigger set_updated_at before update on public.application_forms
  for each row execute function public.set_updated_at();

alter table public.application_forms enable row level security;

drop policy if exists application_forms_public_read on public.application_forms;
create policy application_forms_public_read on public.application_forms
  for select to anon, authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.status <> 'draft'));

drop policy if exists application_forms_staff_all on public.application_forms;
create policy application_forms_staff_all on public.application_forms
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', event_id))
  with check (public.is_super_admin() or public.has_event_role('event_editor', event_id));

-- Which form an application came in through, and its answers to the form's
-- extra questions as [{ label, value }]. Deleting a form keeps the applications.
alter table public.delegate_applications
  add column if not exists form_id uuid references public.application_forms (id) on delete set null,
  add column if not exists answers jsonb not null default '[]'::jsonb;
alter table public.eb_applications
  add column if not exists form_id uuid references public.application_forms (id) on delete set null,
  add column if not exists answers jsonb not null default '[]'::jsonb;

-- Backfill: events that already accept applications get a default form each,
-- served at the existing /register and /eb-apply URLs.
insert into public.application_forms (event_id, kind, slug, title, intro, is_open)
select id, 'delegate', 'register', 'Delegate registration',
       'Complete the three steps below. You will receive your committee and portfolio allotment by email once the Secretariat has reviewed applications.',
       true
from public.events where enable_native_reg
on conflict (event_id, slug) do nothing;

insert into public.application_forms (event_id, kind, slug, title, intro, is_open)
select id, 'eb', 'eb-apply', 'Executive Board application',
       'Complete the steps below. The Secretariat will review applications and respond by email.',
       true
from public.events where enable_eb_apps
on conflict (event_id, slug) do nothing;
