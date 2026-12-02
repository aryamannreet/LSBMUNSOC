-- Editable Main Hub home page copy (hero, secretariat band, campus band).
-- Edited from Studio > Global Society > Home page. The page falls back to
-- built-in defaults for any missing field, so this row is optional.
insert into public.society_settings (key, value, description, is_public)
values (
  'home_page',
  $json${
    "hero": {
      "eyebrow": "Legacy School Bangalore // Bengaluru",
      "line1": "Model UN.",
      "line2": "Moot Court.",
      "line3": "Intra-MUN.",
      "body": "The Legacy MUN Society trains students to research, argue and negotiate. We host conferences, send delegations, and publish the resources we wish we had on day one.",
      "primary_label": "Explore Conferences",
      "primary_href": "/conferences",
      "secondary_label": "Delegate Resources",
      "secondary_href": "/resources"
    },
    "flagship": {
      "empty_text": "Our next flagship conference will be announced soon. Browse the directory for past and upcoming events.",
      "cta_label": "Open the microsite"
    },
    "secretariat": {
      "eyebrow": "Executive Board // 2026–27",
      "heading": "The Secretariat",
      "button_label": "Full Roster",
      "limit": 4
    },
    "campus": {
      "eyebrow": "Campus & Venue",
      "heading": "Legacy School Bangalore",
      "address": "6/1A, 6/2, Byrathi, Hennur–Bagalur Main Road, Bengaluru, Karnataka 560077, India",
      "transit_label": "Transit Access",
      "transit_value": "25 min from BLR Airport",
      "maps_url": "https://maps.google.com/?q=Legacy+School+Bangalore+Byrathi",
      "maps_button_label": "Open in Google Maps",
      "map_embed_url": "https://www.openstreetmap.org/export/embed.html?bbox=77.6360%2C13.0540%2C77.6610%2C13.0730&layer=mapnik&marker=13.0637%2C77.6486"
    }
  }$json$::jsonb,
  'Main Hub home page copy: hero, flagship fallback, secretariat band, campus band',
  true
)
on conflict (key) do nothing;
