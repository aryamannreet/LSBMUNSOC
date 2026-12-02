-- Main Hub support: external delegation trips, document codes, secretariat tiers.

-- Events: externally hosted delegation trips link out instead of to a microsite.
alter table public.events
  add column if not exists is_external boolean not null default false,
  add column if not exists external_url text;

-- Resources: monospace document code + two new categories.
alter table public.resources
  add column if not exists doc_code text;

alter table public.resources drop constraint if exists resources_category_check;
alter table public.resources
  add constraint resources_category_check check (
    category in (
      'background_guide',
      'rules_of_procedure',
      'handbook',
      'form',
      'moot_memorial_guide',
      'position_paper',
      'other'
    )
  );

-- Secretariat: grouping tier for the public directory.
alter table public.secretariat
  add column if not exists tier text not null default 'executive'
    check (tier in ('executive', 'head'));

update public.secretariat
  set tier = 'head'
  where event_id is not null;
