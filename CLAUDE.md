# CLAUDE.md — Legacy MUN Society Platform

## Project
Legacy MUN Society (Legacy School Bangalore) two-tier platform:
- `/` — Main Hub (society-wide: about, secretariat, resources, press, inquiries)
- `/events/[slug]` — customizable event microsites, assembled from JSON block configs (`event_pages.blocks`) with per-event / per-page theme tokens
- `/admin` — Operations (applications, chairing, crisis, press desk) & Studio (page/block/theme editor)

Roles (Supabase RLS): `super_admin`, `event_editor`, `chair`, `crisis_director`, `ipc_press`. Public is read-only and never sees `draft` events.

## Next.js version warning
This is a newer Next.js than most training data (see `AGENTS.md`). Before writing routing, caching, or request-API code, read the relevant guide in `node_modules/next/dist/docs/`. Notably `cookies()`, `headers()`, `params`, and `searchParams` are **async**.

## Tooling
- Always use `bun` and `bunx`. Never `npm`, `npx`, `yarn`, or `pnpm`.
- Install: `bun add <pkg>` / `bun add -d <pkg>`
- Typecheck: `bunx tsc --noEmit`
- Lint: `bun run lint` · Build: `bun run build` · Dev: `bun run dev`

## Design System (60-30-10)
- **60% canvas** `#F9F8F6` · **30% elevated cards** `#FFFFFF` with `1px` `#E2E8F0` hairline borders. **No heavy drop shadows** (at most none; use borders for elevation).
- **Ink** `#0F172A` for text.
- **LSB Royal Blue `#1565B4`** — display headers, active nav, primary buttons.
- **LSB Leaf Green `#689F38`** — SURGICAL ACCENT ONLY: `2px` horizontal accent rules, live pulse dots, subtle link-hover underlines. Never large backgrounds, never solid buttons.
- Event microsites override colors through `ThemeTokens` (`primary_color`, `accent_color`, `bg_color`, `text_color`, `border_style`). Resolve as event theme, then page `theme_override`. Apply via CSS variables, not hardcoded hex, inside block components.

## Fonts (`next/font/google`)
- `Playfair Display` — display/headings, letter-spacing `-0.02em`
- `Plus Jakarta Sans` — body and UI
- `JetBrains Mono` — metadata, codes, timers: `11px`, uppercase, `0.08em` tracking

## Motion (`framer-motion`)
- Single easing everywhere: cubic-bezier `[0.16, 1, 0.3, 1]` (deceleration). **No bouncy springs.**
- Always respect `prefers-reduced-motion` (use `useReducedMotion` / `MotionConfig reducedMotion="user"`).

## Conventions
- Server Components by default. Add `'use client'` only on interactive leaves (accordions, live timers, Realtime subscribers, forms).
- Import DB types from `@/types/database` (rows, `Database`, `BlockConfig`, `ThemeTokens`). Do not redefine them.
- Supabase clients: browser in `@/lib/supabase/client`, server in `@/lib/supabase/server` (`await createClient()`).
- Any user- or editor-supplied HTML (notably `custom_html_css_block`) must go through `isomorphic-dompurify` before render.
- Email via `resend`, only from server code. Never expose the service-role key or `RESEND_API_KEY` to the client.
- Secrets live in `.env.local` (gitignored). Do not print or commit them.
- Schema changes go in new numbered files under `supabase/migrations/`; keep `src/types/database.ts` in sync by hand.
- Realtime is enabled on `committee_portfolios`, `chairing_sessions`, `crisis_updates` only.
- Keep PII tables (`delegate_applications`, `eb_applications`, `inquiries`, `ipc_assignments`) off public read paths.
