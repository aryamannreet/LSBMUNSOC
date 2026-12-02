-- Legacy MUN Society platform: schema, RLS, Realtime.
-- Mirrors src/types/database.ts. Keep both in sync.


-- ---------------------------------------------------------------------
-- Utility: updated_at trigger
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

-- Role assignments. event_id NULL = role applies to every event.
create table public.user_roles (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null check (role in ('super_admin','event_editor','chair','crisis_director','ipc_press')),
  event_id   uuid,  -- FK added after events exists
  created_at timestamptz not null default now()
);

create table public.events (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null,
  type             text not null check (type in ('mun','moot_court','intra_mun')),
  status           text not null default 'draft' check (status in ('draft','published','live','archived')),
  tagline          text,
  description      text,
  start_date       date,
  end_date         date,
  venue            text,
  cover_image_url  text,
  theme            jsonb not null default '{
    "primary_color": "#1565B4",
    "accent_color": "#689F38",
    "bg_color": "#F9F8F6",
    "text_color": "#0F172A",
    "border_style": "hairline"
  }'::jsonb,
  registration_open boolean not null default false,
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

alter table public.user_roles
  add constraint user_roles_event_id_fkey
  foreign key (event_id) references public.events (id) on delete cascade;

create table public.committee_portfolios (
  id                      uuid primary key default gen_random_uuid(),
  event_id                uuid not null references public.events (id) on delete cascade,
  slug                    text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name                    text not null,
  abbreviation            text,
  kind                    text not null default 'general' check (kind in ('general','crisis','press','bench')),
  agenda                  text,
  description             text,
  capacity                integer check (capacity is null or capacity > 0),
  portfolios              jsonb not null default '[]'::jsonb,
  live_status             text not null default 'upcoming' check (live_status in ('upcoming','in_session','recess','closed')),
  chair_user_id           uuid references auth.users (id) on delete set null,
  crisis_director_user_id uuid references auth.users (id) on delete set null,
  sort_order              integer not null default 0,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (event_id, slug)
);

create table public.event_pages (
  id             uuid primary key default gen_random_uuid(),
  event_id       uuid not null references public.events (id) on delete cascade,
  slug           text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title          text not null,
  kind           text not null default 'custom' check (kind in ('event_home','committee','custom')),
  committee_id   uuid references public.committee_portfolios (id) on delete set null,
  theme_override jsonb,
  blocks         jsonb not null default '[]'::jsonb check (jsonb_typeof(blocks) = 'array'),
  is_published   boolean not null default false,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (event_id, slug)
);

create table public.delegate_applications (
  id                    uuid primary key default gen_random_uuid(),
  event_id              uuid not null references public.events (id) on delete cascade,
  committee_id          uuid references public.committee_portfolios (id) on delete set null,
  full_name             text not null,
  email                 text not null,
  phone                 text,
  grade                 text,
  school                text,
  portfolio_preferences text[] not null default '{}',
  experience            text,
  status                text not null default 'pending' check (status in ('pending','shortlisted','accepted','waitlisted','rejected')),
  allocated_portfolio   text,
  internal_notes        text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create table public.eb_applications (
  id                   uuid primary key default gen_random_uuid(),
  event_id             uuid not null references public.events (id) on delete cascade,
  full_name            text not null,
  email                text not null,
  grade                text,
  position             text not null check (position in ('chair','vice_chair','rapporteur','crisis_director','judge','press')),
  committee_preference text,
  experience           text,
  motivation           text,
  status               text not null default 'pending' check (status in ('pending','shortlisted','accepted','waitlisted','rejected')),
  internal_notes       text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create table public.chairing_sessions (
  id                    uuid primary key default gen_random_uuid(),
  committee_id          uuid not null references public.committee_portfolios (id) on delete cascade,
  session_number        integer not null check (session_number > 0),
  title                 text not null,
  status                text not null default 'scheduled' check (status in ('scheduled','in_progress','suspended','closed')),
  current_motion        text,
  speaking_time_seconds integer not null default 90 check (speaking_time_seconds > 0),
  speakers_list         jsonb not null default '[]'::jsonb check (jsonb_typeof(speakers_list) = 'array'),
  chair_user_id         uuid references auth.users (id) on delete set null,
  started_at            timestamptz,
  ended_at              timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (committee_id, session_number)
);

create table public.speech_logs (
  id               uuid primary key default gen_random_uuid(),
  session_id       uuid not null references public.chairing_sessions (id) on delete cascade,
  speaker_name     text not null,
  portfolio        text,
  kind             text not null default 'gsl' check (kind in ('gsl','moderated_caucus','poi','right_of_reply','other')),
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  notes            text,
  score            numeric(3,1) check (score is null or (score >= 0 and score <= 10)),
  created_at       timestamptz not null default now()
);

create table public.crisis_updates (
  id             uuid primary key default gen_random_uuid(),
  committee_id   uuid not null references public.committee_portfolios (id) on delete cascade,
  title          text not null,
  body           text not null,
  severity       text not null default 'info' check (severity in ('info','breaking','critical')),
  is_public      boolean not null default false,
  author_user_id uuid references auth.users (id) on delete set null,
  published_at   timestamptz not null default now(),
  created_at     timestamptz not null default now()
);

create table public.ipc_assignments (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid not null references public.events (id) on delete cascade,
  committee_id     uuid references public.committee_portfolios (id) on delete set null,
  journalist_name  text not null,
  journalist_email text,
  agency           text,
  role             text not null check (role in ('journalist','photographer','editor')),
  user_id          uuid references auth.users (id) on delete set null,
  status           text not null default 'assigned' check (status in ('assigned','active','released')),
  created_at       timestamptz not null default now()
);

create table public.press_articles (
  id              uuid primary key default gen_random_uuid(),
  event_id        uuid not null references public.events (id) on delete cascade,
  committee_id    uuid references public.committee_portfolios (id) on delete set null,
  assignment_id   uuid references public.ipc_assignments (id) on delete set null,
  slug            text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           text not null,
  excerpt         text,
  body            text not null,
  author_name     text not null,
  cover_image_url text,
  status          text not null default 'draft' check (status in ('draft','review','published')),
  published_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (event_id, slug)
);

create table public.secretariat (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid references public.events (id) on delete cascade,
  name         text not null,
  title        text not null,
  bio          text,
  grade        text,
  photo_url    text,
  socials      jsonb not null default '{}'::jsonb,
  sort_order   integer not null default 0,
  is_published boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.resources (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid references public.events (id) on delete cascade,
  committee_id uuid references public.committee_portfolios (id) on delete set null,
  title        text not null,
  description  text,
  category     text not null default 'other' check (category in ('background_guide','rules_of_procedure','handbook','form','other')),
  file_url     text not null,
  sort_order   integer not null default 0,
  is_public    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.society_settings (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique,
  value       jsonb not null,
  description text,
  is_public   boolean not null default false,
  updated_at  timestamptz not null default now()
);

create table public.inquiries (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid references public.events (id) on delete set null,
  name       text not null,
  email      text not null,
  subject    text,
  message    text not null,
  status     text not null default 'new' check (status in ('new','read','replied','archived')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Indexes: every FK and every slug
-- ---------------------------------------------------------------------
create unique index user_roles_unique_idx
  on public.user_roles (user_id, role, coalesce(event_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index user_roles_user_id_idx             on public.user_roles (user_id);
create index user_roles_event_id_idx            on public.user_roles (event_id);

-- events.slug already has a unique index
create index events_status_idx                  on public.events (status);
create index events_created_by_idx              on public.events (created_by);

create index committee_portfolios_event_id_idx  on public.committee_portfolios (event_id);
create index committee_portfolios_slug_idx      on public.committee_portfolios (slug);
create index committee_portfolios_chair_idx     on public.committee_portfolios (chair_user_id);
create index committee_portfolios_crisis_idx    on public.committee_portfolios (crisis_director_user_id);

create index event_pages_event_id_idx           on public.event_pages (event_id);
create index event_pages_slug_idx               on public.event_pages (slug);
create index event_pages_committee_id_idx       on public.event_pages (committee_id);

create index delegate_applications_event_idx    on public.delegate_applications (event_id);
create index delegate_applications_committee_idx on public.delegate_applications (committee_id);
create index eb_applications_event_idx          on public.eb_applications (event_id);

create index chairing_sessions_committee_idx    on public.chairing_sessions (committee_id);
create index chairing_sessions_chair_idx        on public.chairing_sessions (chair_user_id);
create index speech_logs_session_idx            on public.speech_logs (session_id);
create index crisis_updates_committee_idx       on public.crisis_updates (committee_id);
create index crisis_updates_author_idx          on public.crisis_updates (author_user_id);

create index ipc_assignments_event_idx          on public.ipc_assignments (event_id);
create index ipc_assignments_committee_idx      on public.ipc_assignments (committee_id);
create index ipc_assignments_user_idx           on public.ipc_assignments (user_id);

create index press_articles_event_id_idx        on public.press_articles (event_id);
create index press_articles_slug_idx            on public.press_articles (slug);
create index press_articles_committee_idx       on public.press_articles (committee_id);
create index press_articles_assignment_idx      on public.press_articles (assignment_id);

create index secretariat_event_id_idx           on public.secretariat (event_id);
create index resources_event_id_idx             on public.resources (event_id);
create index resources_committee_id_idx         on public.resources (committee_id);
create index inquiries_event_id_idx             on public.inquiries (event_id);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
create trigger set_updated_at before update on public.events                for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.event_pages           for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.committee_portfolios  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.delegate_applications for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.eb_applications       for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.chairing_sessions     for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.press_articles        for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.secretariat           for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.resources             for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.society_settings      for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- RLS helper functions (SECURITY DEFINER so policies do not recurse
-- through RLS on the tables they inspect)
-- ---------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'super_admin'
      and ur.event_id is null
  );
$$;

-- True if the caller holds `r` globally (event_id null) or for event `eid`.
create or replace function public.has_event_role(r text, eid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = r
      and (ur.event_id is null or ur.event_id = eid)
  );
$$;

-- Public may see an event unless it is a draft.
create or replace function public.event_is_public(eid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.events e where e.id = eid and e.status <> 'draft'
  );
$$;

create or replace function public.committee_event_id(cid uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select c.event_id from public.committee_portfolios c where c.id = cid;
$$;

create or replace function public.is_committee_chair(cid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.committee_portfolios c
    where c.id = cid and c.chair_user_id = (select auth.uid())
  );
$$;

create or replace function public.is_committee_crisis_director(cid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.committee_portfolios c
    where c.id = cid and c.crisis_director_user_id = (select auth.uid())
  );
$$;

-- Lock helpers down: callable by signed-in users and anon (policies run as the caller).
revoke all on function public.is_super_admin()                  from public;
revoke all on function public.has_event_role(text, uuid)        from public;
revoke all on function public.event_is_public(uuid)             from public;
revoke all on function public.committee_event_id(uuid)          from public;
revoke all on function public.is_committee_chair(uuid)          from public;
revoke all on function public.is_committee_crisis_director(uuid) from public;
grant execute on function public.is_super_admin()                   to anon, authenticated;
grant execute on function public.has_event_role(text, uuid)         to anon, authenticated;
grant execute on function public.event_is_public(uuid)              to anon, authenticated;
grant execute on function public.committee_event_id(uuid)           to anon, authenticated;
grant execute on function public.is_committee_chair(uuid)           to anon, authenticated;
grant execute on function public.is_committee_crisis_director(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------
alter table public.user_roles            enable row level security;
alter table public.events                enable row level security;
alter table public.event_pages           enable row level security;
alter table public.committee_portfolios  enable row level security;
alter table public.delegate_applications enable row level security;
alter table public.eb_applications       enable row level security;
alter table public.chairing_sessions     enable row level security;
alter table public.speech_logs           enable row level security;
alter table public.crisis_updates        enable row level security;
alter table public.ipc_assignments       enable row level security;
alter table public.press_articles        enable row level security;
alter table public.secretariat           enable row level security;
alter table public.resources             enable row level security;
alter table public.society_settings      enable row level security;
alter table public.inquiries             enable row level security;

-- ---------------------------------------------------------------------
-- user_roles: users see their own; only super_admin manages
-- ---------------------------------------------------------------------
create policy user_roles_select_own on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_super_admin());
create policy user_roles_admin_write on public.user_roles
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ---------------------------------------------------------------------
-- events
-- ---------------------------------------------------------------------
create policy events_public_read on public.events
  for select to anon, authenticated
  using (status <> 'draft');
create policy events_staff_read on public.events
  for select to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', id));
create policy events_super_admin_all on public.events
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());
-- Editors may update events they are assigned to, but not create or delete them.
create policy events_editor_update on public.events
  for update to authenticated
  using (public.has_event_role('event_editor', id))
  with check (public.has_event_role('event_editor', id));

-- ---------------------------------------------------------------------
-- event_pages
-- ---------------------------------------------------------------------
create policy event_pages_public_read on public.event_pages
  for select to anon, authenticated
  using (is_published and public.event_is_public(event_id));
create policy event_pages_staff_all on public.event_pages
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', event_id))
  with check (public.is_super_admin() or public.has_event_role('event_editor', event_id));

-- ---------------------------------------------------------------------
-- committee_portfolios (Realtime)
-- ---------------------------------------------------------------------
create policy committees_public_read on public.committee_portfolios
  for select to anon, authenticated
  using (public.event_is_public(event_id));
create policy committees_staff_all on public.committee_portfolios
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', event_id))
  with check (public.is_super_admin() or public.has_event_role('event_editor', event_id));
-- Chairs / crisis directors may update their own committee (live status, allocations).
create policy committees_runner_update on public.committee_portfolios
  for update to authenticated
  using (chair_user_id = (select auth.uid()) or crisis_director_user_id = (select auth.uid()))
  with check (chair_user_id = (select auth.uid()) or crisis_director_user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Applications: public may submit (pending only); staff read and triage
-- ---------------------------------------------------------------------
create policy delegate_apps_public_insert on public.delegate_applications
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and allocated_portfolio is null
    and internal_notes is null
    and exists (select 1 from public.events e where e.id = event_id and e.status <> 'draft' and e.registration_open)
  );
create policy delegate_apps_staff_all on public.delegate_applications
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', event_id))
  with check (public.is_super_admin() or public.has_event_role('event_editor', event_id));

create policy eb_apps_public_insert on public.eb_applications
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and internal_notes is null
    and exists (select 1 from public.events e where e.id = event_id and e.status <> 'draft' and e.registration_open)
  );
create policy eb_apps_staff_all on public.eb_applications
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', event_id))
  with check (public.is_super_admin() or public.has_event_role('event_editor', event_id));

-- ---------------------------------------------------------------------
-- chairing_sessions (Realtime): public live read; chairs run their own
-- ---------------------------------------------------------------------
create policy chairing_public_read on public.chairing_sessions
  for select to anon, authenticated
  using (public.event_is_public(public.committee_event_id(committee_id)));
create policy chairing_staff_all on public.chairing_sessions
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', public.committee_event_id(committee_id)))
  with check (public.is_super_admin() or public.has_event_role('event_editor', public.committee_event_id(committee_id)));
create policy chairing_chair_all on public.chairing_sessions
  for all to authenticated
  using (public.is_committee_chair(committee_id))
  with check (public.is_committee_chair(committee_id));

-- speech_logs: private working record (scores); not public
create policy speech_logs_staff_all on public.speech_logs
  for all to authenticated
  using (
    public.is_super_admin()
    or exists (
      select 1 from public.chairing_sessions s
      where s.id = session_id
        and public.has_event_role('event_editor', public.committee_event_id(s.committee_id))
    )
  )
  with check (
    public.is_super_admin()
    or exists (
      select 1 from public.chairing_sessions s
      where s.id = session_id
        and public.has_event_role('event_editor', public.committee_event_id(s.committee_id))
    )
  );
create policy speech_logs_chair_all on public.speech_logs
  for all to authenticated
  using (
    exists (
      select 1 from public.chairing_sessions s
      where s.id = session_id and public.is_committee_chair(s.committee_id)
    )
  )
  with check (
    exists (
      select 1 from public.chairing_sessions s
      where s.id = session_id and public.is_committee_chair(s.committee_id)
    )
  );

-- ---------------------------------------------------------------------
-- crisis_updates (Realtime): public sees is_public rows; crisis directors run theirs
-- ---------------------------------------------------------------------
create policy crisis_public_read on public.crisis_updates
  for select to anon, authenticated
  using (is_public and public.event_is_public(public.committee_event_id(committee_id)));
create policy crisis_staff_all on public.crisis_updates
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', public.committee_event_id(committee_id)))
  with check (public.is_super_admin() or public.has_event_role('event_editor', public.committee_event_id(committee_id)));
create policy crisis_director_all on public.crisis_updates
  for all to authenticated
  using (public.is_committee_crisis_director(committee_id))
  with check (public.is_committee_crisis_director(committee_id));

-- ---------------------------------------------------------------------
-- ipc_assignments (journalist PII): staff + press desk only
-- ---------------------------------------------------------------------
create policy ipc_assignments_staff_all on public.ipc_assignments
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', event_id))
  with check (public.is_super_admin() or public.has_event_role('event_editor', event_id));
create policy ipc_assignments_press_read on public.ipc_assignments
  for select to authenticated
  using (public.has_event_role('ipc_press', event_id));

-- ---------------------------------------------------------------------
-- press_articles: public reads published; ipc_press writes drafts/review only
-- ---------------------------------------------------------------------
create policy press_public_read on public.press_articles
  for select to anon, authenticated
  using (status = 'published' and public.event_is_public(event_id));
create policy press_staff_all on public.press_articles
  for all to authenticated
  using (public.is_super_admin() or public.has_event_role('event_editor', event_id))
  with check (public.is_super_admin() or public.has_event_role('event_editor', event_id));
create policy press_desk_read on public.press_articles
  for select to authenticated
  using (public.has_event_role('ipc_press', event_id));
create policy press_desk_insert on public.press_articles
  for insert to authenticated
  with check (public.has_event_role('ipc_press', event_id) and status in ('draft','review'));
create policy press_desk_update on public.press_articles
  for update to authenticated
  using (public.has_event_role('ipc_press', event_id) and status in ('draft','review'))
  with check (public.has_event_role('ipc_press', event_id) and status in ('draft','review'));

-- ---------------------------------------------------------------------
-- secretariat, resources
-- ---------------------------------------------------------------------
create policy secretariat_public_read on public.secretariat
  for select to anon, authenticated
  using (is_published and (event_id is null or public.event_is_public(event_id)));
create policy secretariat_staff_all on public.secretariat
  for all to authenticated
  using (
    public.is_super_admin()
    or (event_id is not null and public.has_event_role('event_editor', event_id))
  )
  with check (
    public.is_super_admin()
    or (event_id is not null and public.has_event_role('event_editor', event_id))
  );

create policy resources_public_read on public.resources
  for select to anon, authenticated
  using (is_public and (event_id is null or public.event_is_public(event_id)));
create policy resources_staff_all on public.resources
  for all to authenticated
  using (
    public.is_super_admin()
    or (event_id is not null and public.has_event_role('event_editor', event_id))
  )
  with check (
    public.is_super_admin()
    or (event_id is not null and public.has_event_role('event_editor', event_id))
  );

-- ---------------------------------------------------------------------
-- society_settings: public reads flagged rows; super_admin manages
-- ---------------------------------------------------------------------
create policy society_settings_public_read on public.society_settings
  for select to anon, authenticated
  using (is_public);
create policy society_settings_admin_all on public.society_settings
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ---------------------------------------------------------------------
-- inquiries: public may submit; staff read and manage
-- ---------------------------------------------------------------------
create policy inquiries_public_insert on public.inquiries
  for insert to anon, authenticated
  with check (
    status = 'new'
    and (event_id is null or public.event_is_public(event_id))
  );
create policy inquiries_staff_all on public.inquiries
  for all to authenticated
  using (
    public.is_super_admin()
    or (event_id is not null and public.has_event_role('event_editor', event_id))
  )
  with check (
    public.is_super_admin()
    or (event_id is not null and public.has_event_role('event_editor', event_id))
  );

-- ---------------------------------------------------------------------
-- Realtime: committee_portfolios, chairing_sessions, crisis_updates
-- REPLICA IDENTITY FULL so UPDATE/DELETE payloads carry the old row.
-- Realtime honors the RLS policies above.
-- ---------------------------------------------------------------------
alter table public.committee_portfolios replica identity full;
alter table public.chairing_sessions    replica identity full;
alter table public.crisis_updates       replica identity full;

alter publication supabase_realtime add table
  public.committee_portfolios,
  public.chairing_sessions,
  public.crisis_updates;
