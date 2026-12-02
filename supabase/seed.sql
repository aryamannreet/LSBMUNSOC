-- Seed data: sample/placeholder content for development.
-- All people, figures, dates, and URLs below are invented samples, not real records.
-- Safe to re-run: every insert is keyed on a fixed id and skips existing rows.

-- ---------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------
insert into public.events
  (id, slug, name, type, status, tagline, description, start_date, end_date, venue, theme, registration_open)
values
  ('e1000000-0000-4000-8000-000000000001', 'legacymun-2026', 'LegacyMUN 2026', 'mun', 'published',
   'Diplomacy, rewritten.',
   'The flagship annual Model United Nations conference of the Legacy MUN Society, bringing delegates from schools across Bangalore together for three days of debate, negotiation, and crisis.',
   '2026-12-04', '2026-12-06', 'Legacy School Bangalore',
   $json${"primary_color":"#1565B4","accent_color":"#689F38","bg_color":"#F9F8F6","text_color":"#0F172A","border_style":"hairline"}$json$::jsonb,
   true),
  ('e1000000-0000-4000-8000-000000000002', 'legacy-moot-court-2026', 'Legacy Moot Court 2026', 'moot_court', 'published',
   'Argue the record.',
   'A two-day moot court competition with a memorial round and oral advocacy rounds before benches of practicing advocates and law faculty.',
   '2027-01-23', '2027-01-24', 'Legacy School Bangalore',
   $json${"primary_color":"#1565B4","accent_color":"#689F38","bg_color":"#F9F8F6","text_color":"#0F172A","border_style":"hairline"}$json$::jsonb,
   true),
  ('e1000000-0000-4000-8000-000000000003', 'lsb-intra-mun', 'LSB Intra-MUN', 'intra_mun', 'published',
   'Where every Legacy delegate begins.',
   'The internal conference for Legacy School Bangalore students, designed for first-time delegates and returning members to practice procedure in a supportive setting.',
   '2027-02-13', '2027-02-13', 'Legacy School Bangalore',
   $json${"primary_color":"#1565B4","accent_color":"#689F38","bg_color":"#F9F8F6","text_color":"#0F172A","border_style":"hairline"}$json$::jsonb,
   false)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Committees / benches
-- ---------------------------------------------------------------------
insert into public.committee_portfolios
  (id, event_id, slug, name, abbreviation, kind, agenda, description, capacity, portfolios, live_status, sort_order)
values
  ('c1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001',
   'unsc', 'United Nations Security Council', 'UNSC', 'general',
   'Maritime security and freedom of navigation in contested straits',
   'The Security Council addresses threats to international peace and security. Delegates negotiate under the weight of the veto.',
   15,
   $json$[
     {"name":"United States of America","status":"allocated","allocated_to":"Sample Delegate A"},
     {"name":"United Kingdom","status":"allocated","allocated_to":"Sample Delegate B"},
     {"name":"France","status":"open"},
     {"name":"Russian Federation","status":"open"},
     {"name":"People's Republic of China","status":"confirmed","allocated_to":"Sample Delegate C"},
     {"name":"India","status":"open"},
     {"name":"Japan","status":"open"},
     {"name":"Brazil","status":"open"},
     {"name":"Ghana","status":"open"},
     {"name":"Mozambique","status":"open"}
   ]$json$::jsonb,
   'upcoming', 1),
  ('c1000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000001',
   'midnight-crisis', 'Midnight Crisis Committee', 'MCC', 'crisis',
   'The last night of the Concordat: a summit collapses and the delegations are locked in',
   'A fast-moving joint crisis committee. Directives, back-room deals, and breaking updates arrive through the night. Portfolios are characters, not countries.',
   20,
   $json$[
     {"name":"The Chancellor","status":"open"},
     {"name":"Minister of Intelligence","status":"open"},
     {"name":"Chief of the General Staff","status":"open"},
     {"name":"The Opposition Leader","status":"open"},
     {"name":"Governor of the Central Bank","status":"open"},
     {"name":"Press Secretary","status":"open"}
   ]$json$::jsonb,
   'upcoming', 2),
  ('c1000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000001',
   'disec', 'Disarmament and International Security Committee', 'DISEC', 'general',
   'Governance of autonomous weapons systems',
   'The First Committee of the General Assembly. Ideal for delegates building their first substantive resolution.',
   40, '[]'::jsonb, 'upcoming', 3),
  ('c1000000-0000-4000-8000-000000000011', 'e1000000-0000-4000-8000-000000000002',
   'supreme-bench', 'Supreme Bench', null, 'bench',
   'Constitutional challenge to a state data-localization mandate (moot proposition)',
   'The final-round bench. Teams argue from a shared moot proposition and record.',
   8, '[]'::jsonb, 'upcoming', 1),
  ('c1000000-0000-4000-8000-000000000012', 'e1000000-0000-4000-8000-000000000002',
   'high-court-bench', 'High Court Bench', null, 'bench',
   'Preliminary rounds on the same moot proposition',
   'Preliminary oral rounds before panels of three.',
   16, '[]'::jsonb, 'upcoming', 2),
  ('c1000000-0000-4000-8000-000000000021', 'e1000000-0000-4000-8000-000000000003',
   'intra-unga', 'Intra-MUN General Assembly', 'UNGA', 'general',
   'Access to clean water in urban areas',
   'A beginner-friendly General Assembly for Legacy students.',
   50, '[]'::jsonb, 'upcoming', 1)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Event pages
-- ---------------------------------------------------------------------

-- LegacyMUN 2026 home (event theme, no override)
insert into public.event_pages
  (id, event_id, slug, title, kind, committee_id, theme_override, blocks, is_published, sort_order)
values
  ('b1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001',
   'home', 'LegacyMUN 2026', 'event_home', null, null,
   $json$[
     {"id":"hero","type":"hero_block","props":{
       "eyebrow":"Legacy School Bangalore",
       "heading":"LegacyMUN 2026",
       "subheading":"Three days. Eleven committees. One chance to rewrite the record.",
       "cta_label":"Register as a delegate",
       "cta_href":"/events/legacymun-2026/register",
       "show_live_indicator":false,
       "meta":[{"label":"Dates","value":"04-06 DEC 2026"},{"label":"Venue","value":"Legacy School Bangalore"}]}},
     {"id":"letter","type":"editorial_letter_or_brief","props":{
       "variant":"letter",
       "heading":"A letter from the Secretary-General",
       "body_markdown":"Welcome to LegacyMUN 2026.\n\nEvery committee this year has been built around a single idea: that good diplomacy is mostly careful listening. We hope you leave with sharper arguments, and better questions.\n\nSee you in committee.",
       "author_name":"Sample Secretary-General",
       "author_title":"Secretary-General, LegacyMUN 2026"}},
     {"id":"committees","type":"committees_or_benches_directory","props":{
       "heading":"Committees","source":"committees","layout":"grid","show_agenda":true}},
     {"id":"timeline","type":"timeline_or_schedule","props":{
       "heading":"Schedule",
       "items":[
         {"time":"Day 1, 09:00","title":"Opening Ceremony","location":"Main Auditorium"},
         {"time":"Day 1, 11:00","title":"Committee Session I","description":"Roll call, agenda setting, opening speeches."},
         {"time":"Day 2, 09:30","title":"Committee Session III","description":"Moderated and unmoderated caucuses; working papers."},
         {"time":"Day 3, 14:00","title":"Closing Ceremony","description":"Awards and valedictory."}]}},
     {"id":"docs","type":"documents_and_guides","props":{
       "heading":"Background guides and rules","category":"background_guide"}},
     {"id":"faq","type":"faq_accordion","props":{
       "heading":"Frequently asked questions",
       "items":[
         {"question":"Who can register?","answer":"Students in grades 8 to 12 from any school. Delegations and individual delegates are both welcome."},
         {"question":"Do I need prior MUN experience?","answer":"No. DISEC is designed for first-time delegates, and every committee has a procedure primer in its background guide."},
         {"question":"What is the dress code?","answer":"Western business formals or traditional formal wear."}]}}
   ]$json$::jsonb,
   true, 0)
on conflict (id) do nothing;

-- UNSC: Royal Blue editorial style
insert into public.event_pages
  (id, event_id, slug, title, kind, committee_id, theme_override, blocks, is_published, sort_order)
values
  ('b1000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000001',
   'unsc', 'United Nations Security Council', 'committee', 'c1000000-0000-4000-8000-000000000001',
   $json${"primary_color":"#1565B4","accent_color":"#689F38","bg_color":"#F9F8F6","text_color":"#0F172A","border_style":"hairline"}$json$::jsonb,
   $json$[
     {"id":"hero","type":"hero_block","props":{
       "eyebrow":"LegacyMUN 2026 / UNSC",
       "heading":"United Nations Security Council",
       "subheading":"Maritime security and freedom of navigation in contested straits",
       "show_live_indicator":false,
       "meta":[{"label":"Council size","value":"15"},{"label":"Procedure","value":"UNSC rules, veto applies"}]}},
     {"id":"brief","type":"editorial_letter_or_brief","props":{
       "variant":"brief",
       "heading":"Committee brief",
       "body_markdown":"Straits carry a large share of global trade, and several are subject to overlapping sovereignty and navigation claims.\n\nThe Council is asked to consider whether existing law of the sea provisions are adequate, and what role, if any, the Council should play in securing passage.\n\n**Questions to consider**\n\n- Where does transit passage end and coastal state authority begin?\n- What is the Council's competence when disputes are legal rather than military?"}},
     {"id":"eb","type":"eb_or_judges_grid","props":{
       "heading":"Executive Board",
       "committee_id":"c1000000-0000-4000-8000-000000000001",
       "members":[
         {"name":"Sample Chair","role":"Chairperson","bio":"Grade 12. Four conferences chaired."},
         {"name":"Sample Vice-Chair","role":"Vice-Chairperson","bio":"Grade 11. Best Delegate, Intra-MUN 2025."},
         {"name":"Sample Rapporteur","role":"Rapporteur","bio":"Grade 11."}]}},
     {"id":"matrix","type":"portfolio_or_country_matrix","props":{
       "heading":"Country matrix",
       "committee_id":"c1000000-0000-4000-8000-000000000001",
       "show_allocation_status":true,
       "columns":5}},
     {"id":"docs","type":"documents_and_guides","props":{
       "heading":"Documents","category":"background_guide"}}
   ]$json$::jsonb,
   true, 1)
on conflict (id) do nothing;

-- Midnight Crisis: dark #0F172A background with #D4AF37 gold accent override
insert into public.event_pages
  (id, event_id, slug, title, kind, committee_id, theme_override, blocks, is_published, sort_order)
values
  ('b1000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000001',
   'midnight-crisis', 'Midnight Crisis Committee', 'committee', 'c1000000-0000-4000-8000-000000000002',
   $json${"primary_color":"#F9F8F6","accent_color":"#D4AF37","bg_color":"#0F172A","text_color":"#E2E8F0","border_style":"solid"}$json$::jsonb,
   $json$[
     {"id":"hero","type":"hero_block","props":{
       "eyebrow":"LegacyMUN 2026 / CRISIS",
       "heading":"Midnight Crisis Committee",
       "subheading":"The last night of the Concordat. The doors are locked.",
       "cta_label":"Read the dossier",
       "cta_href":"#brief",
       "show_live_indicator":true,
       "meta":[{"label":"Format","value":"Continuous crisis"},{"label":"Portfolios","value":"Characters"}]}},
     {"id":"brief","type":"editorial_letter_or_brief","props":{
       "variant":"brief",
       "heading":"Dossier",
       "body_markdown":"At 23:40 the summit hall was sealed. By midnight, three delegations had stopped answering their phones.\n\nYou hold one of six offices. Each has secrets, assets, and a reason to trust no one in the room.\n\nDirectives are read at the top of every hour."}},
     {"id":"matrix","type":"portfolio_or_country_matrix","props":{
       "heading":"The offices",
       "committee_id":"c1000000-0000-4000-8000-000000000002",
       "show_allocation_status":false,
       "columns":3}},
     {"id":"timeline","type":"timeline_or_schedule","props":{
       "heading":"The night",
       "items":[
         {"time":"23:40","title":"Hall sealed"},
         {"time":"00:00","title":"First directive window"},
         {"time":"02:00","title":"Communications blackout"},
         {"time":"05:30","title":"Dawn vote"}]}},
     {"id":"faq","type":"faq_accordion","props":{
       "heading":"Crisis procedure",
       "items":[
         {"question":"How do I submit a directive?","answer":"Write it on the directive form and pass it to the crisis staff. Personal directives are private; joint directives require sponsors."},
         {"question":"Can I coordinate with other offices?","answer":"Yes, through notes. All notes pass through crisis staff."}]}},
     {"id":"stamp","type":"custom_html_css_block","props":{
       "html":"<div class=\"classified\">CLASSIFIED / EYES ONLY</div>",
       "css":".classified{display:inline-block;border:1px solid #D4AF37;color:#D4AF37;padding:6px 12px;font-family:ui-monospace,monospace;font-size:11px;letter-spacing:.08em}"}}
   ]$json$::jsonb,
   true, 2)
on conflict (id) do nothing;

-- Moot Court home
insert into public.event_pages
  (id, event_id, slug, title, kind, committee_id, theme_override, blocks, is_published, sort_order)
values
  ('b1000000-0000-4000-8000-000000000011', 'e1000000-0000-4000-8000-000000000002',
   'home', 'Legacy Moot Court 2026', 'event_home', null, null,
   $json$[
     {"id":"hero","type":"hero_block","props":{
       "eyebrow":"Legacy School Bangalore",
       "heading":"Legacy Moot Court 2026",
       "subheading":"Argue the record.",
       "cta_label":"Register a team",
       "cta_href":"/events/legacy-moot-court-2026/register",
       "meta":[{"label":"Dates","value":"23-24 JAN 2027"},{"label":"Format","value":"Memorial + oral rounds"}]}},
     {"id":"brief","type":"editorial_letter_or_brief","props":{
       "variant":"brief",
       "heading":"The moot proposition",
       "body_markdown":"Teams will argue a constitutional challenge to a state-level data-localization mandate. The full proposition and clarifications will be released with the rules."}},
     {"id":"benches","type":"committees_or_benches_directory","props":{
       "heading":"Benches","source":"benches","layout":"list","show_agenda":true}},
     {"id":"judges","type":"eb_or_judges_grid","props":{
       "heading":"Judges",
       "members":[
         {"name":"Sample Advocate","role":"Presiding Judge, Supreme Bench","bio":"Practicing advocate (sample)."},
         {"name":"Sample Professor","role":"Judge","bio":"Law faculty (sample)."}]}},
     {"id":"docs","type":"documents_and_guides","props":{"heading":"Rules and moot proposition"}}
   ]$json$::jsonb,
   true, 0)
on conflict (id) do nothing;

-- LSB Intra-MUN home
insert into public.event_pages
  (id, event_id, slug, title, kind, committee_id, theme_override, blocks, is_published, sort_order)
values
  ('b1000000-0000-4000-8000-000000000021', 'e1000000-0000-4000-8000-000000000003',
   'home', 'LSB Intra-MUN', 'event_home', null, null,
   $json$[
     {"id":"hero","type":"hero_block","props":{
       "eyebrow":"Legacy School Bangalore",
       "heading":"LSB Intra-MUN",
       "subheading":"Where every Legacy delegate begins.",
       "meta":[{"label":"Date","value":"13 FEB 2027"},{"label":"Open to","value":"LSB students"}]}},
     {"id":"committees","type":"committees_or_benches_directory","props":{
       "heading":"Committees","source":"committees","layout":"list","show_agenda":true}},
     {"id":"faq","type":"faq_accordion","props":{
       "heading":"New to MUN?",
       "items":[
         {"question":"Do I need experience?","answer":"No. Members of the society run a short procedure workshop beforehand."}]}}
   ]$json$::jsonb,
   true, 0)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Secretariat (society-wide when event_id is null)
-- ---------------------------------------------------------------------
insert into public.secretariat (id, event_id, name, title, bio, grade, sort_order, is_published)
values
  ('f1000000-0000-4000-8000-000000000001', null, 'Aarav Menon', 'President', 'Leads the society and represents it to the school administration.', '12', 1, true),
  ('f1000000-0000-4000-8000-000000000002', null, 'Ishita Rao', 'Vice-President', 'Oversees training, workshops, and delegate development.', '12', 2, true),
  ('f1000000-0000-4000-8000-000000000003', null, 'Kabir Shetty', 'Director of Operations', 'Runs logistics, registration, and venue planning.', '11', 3, true),
  ('f1000000-0000-4000-8000-000000000004', null, 'Meera Iyer', 'Director of Communications', 'Leads press, social, and the International Press Corps.', '11', 4, true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Resources (placeholder URLs)
-- ---------------------------------------------------------------------
insert into public.resources (id, event_id, committee_id, title, description, category, file_url, sort_order, is_public)
values
  ('d1000000-0000-4000-8000-000000000001', null, null, 'Legacy MUN Handbook', 'Introduction to Model UN for first-time delegates.', 'handbook', 'https://example.com/resources/legacy-mun-handbook.pdf', 1, true),
  ('d1000000-0000-4000-8000-000000000002', null, null, 'Rules of Procedure', 'Society-wide rules of procedure used across conferences.', 'rules_of_procedure', 'https://example.com/resources/rules-of-procedure.pdf', 2, true),
  ('d1000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', 'UNSC Background Guide', 'LegacyMUN 2026 UNSC background guide.', 'background_guide', 'https://example.com/resources/legacymun-2026-unsc-bg.pdf', 1, true),
  ('d1000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000002', 'Midnight Crisis Dossier', 'Starting dossier for the Midnight Crisis Committee.', 'background_guide', 'https://example.com/resources/legacymun-2026-mcc-dossier.pdf', 2, true),
  ('d1000000-0000-4000-8000-000000000005', 'e1000000-0000-4000-8000-000000000002', null, 'Moot Proposition and Rules', 'Moot proposition, clarifications, and scoring rubric.', 'handbook', 'https://example.com/resources/moot-court-2026-proposition.pdf', 1, true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Society settings / metrics (sample figures)
-- ---------------------------------------------------------------------
insert into public.society_settings (id, key, value, description, is_public)
values
  ('51000000-0000-4000-8000-000000000001', 'society_name', '"Legacy MUN Society"'::jsonb, 'Display name', true),
  ('51000000-0000-4000-8000-000000000002', 'society_metrics',
   $json${"conferences_hosted":12,"delegates_trained":850,"partner_schools":24,"awards_won":63}$json$::jsonb,
   'Headline metrics shown on the Main Hub (sample figures; replace with verified numbers)', true),
  ('51000000-0000-4000-8000-000000000003', 'contact_email', '"mun@example.com"'::jsonb, 'Public contact address (placeholder)', true),
  ('51000000-0000-4000-8000-000000000004', 'inquiry_notify_email', '"admin@example.com"'::jsonb, 'Internal inquiry recipient (placeholder)', false)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Sample live data for Realtime testing
-- ---------------------------------------------------------------------
insert into public.chairing_sessions
  (id, committee_id, session_number, title, status, current_motion, speaking_time_seconds, speakers_list)
values
  ('a1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', 1,
   'Session I: Opening', 'scheduled', null, 90,
   $json$["France","India","Japan"]$json$::jsonb)
on conflict (id) do nothing;

insert into public.crisis_updates (id, committee_id, title, body, severity, is_public)
values
  ('a2000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000002',
   'Hall sealed',
   'Security reports that all exits to the summit hall have been sealed from the outside. No statement has been issued.',
   'breaking', true)
on conflict (id) do nothing;
