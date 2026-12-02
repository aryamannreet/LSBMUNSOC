-- Editable main-menu settings (column labels, links, visibility, order,
-- sublink overrides, register button label). Edited from Studio > Global
-- Society > Menu. The navbar falls back to built-in defaults, so this row is
-- optional.
insert into public.society_settings (key, value, description, is_public)
values (
  'site_nav',
  $json${
    "modules": [
      { "id": "conferences", "label": "conferences", "href": "/conferences", "visible": true, "sublinks": [] },
      { "id": "resources",   "label": "resources",   "href": "/resources",   "visible": true, "sublinks": [] },
      { "id": "secretariat", "label": "secretariat", "href": "/secretariat", "visible": true, "sublinks": [] },
      { "id": "contact",     "label": "contact",     "href": "/contact",     "visible": true, "sublinks": [] }
    ],
    "register_label": "Register Now"
  }$json$::jsonb,
  'Main menu: column labels, links, visibility, order, sublink overrides',
  true
)
on conflict (key) do nothing;
