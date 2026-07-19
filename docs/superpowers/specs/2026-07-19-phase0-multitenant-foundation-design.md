# Phase 0: Multi-Tenant Foundation — Design Spec

## Context

This repo (`sales-crm`) previously held a single-org internal "Sales Tracker
CRM" (Kanban board, Lead Log, Dashboard, Projection module — see
[`2026-07-19-sales-tracker-crm-design.md`](2026-07-19-sales-tracker-crm-design.md)).
That product is being **replaced entirely**. The new product is a
multi-tenant, mobile-first "Lead Engagement CRM" SaaS — a Privyr-style CRM
built from scratch for any service/product business, sold to external
customers as multiple independent organizations (tenants) on one codebase.

The full product spec spans 8 build phases (Clients, Content, Lead Sources,
Sequences, Team, WhatsApp AI Agent, Analytics/Billing, Polish). This document
covers **Phase 0 only**: tech stack, repo scaffold, auth + multi-tenant org
model, and an empty shell of the top-level module nav. Later phases get their
own specs as they're brainstormed.

### Reference product

The user supplied a 19-page PDF walkthrough of their real Privyr account
(Welcome checklist, Clients list w/ 4 tabs, client detail page, Content tabs,
Activities timeline+calendar, Team dashboard, locked Analytics preview,
Automations w/ ~50 lead-source integration cards and 9 WhatsApp automation
cards). This is the primary visual/UX reference for the whole product,
reviewed page-by-page (not just skimmed as text) before this design was
written.

**Branding decision**: replicate Privyr's UX faithfully (nav structure, page
layouts, card patterns, interaction flows, feature set) but with **original
branding** — our own logo, product name, and color palette that plays a
similar *role* (teal primary actions, purple/blue gradient accents) without
copying Privyr's exact logo mark or hex values. Privyr's logo and name are
their trademark; this product is being built for external distribution, not
personal/internal use only.

Working product name for now: **"Pipeline"** (a placeholder — just a string
in `package.json` / page titles, not baked into the data model, trivial to
rename later).

## Relationship to the existing repo

- Reuse this directory and its git history (per user decision) rather than
  starting a fresh repo.
- Reuse the existing Supabase project (same URL/keys already in
  `.env.local`) rather than provisioning a new one.
- The old schema (`users`, `leads`, `pipeline_stages`, no `organization_id`)
  is dropped and replaced with the multi-tenant schema below. Any existing
  test data in that Supabase project is discarded — this was explicitly
  confirmed with the user.
- Existing frontend scaffolding (Next.js App Router, Tailwind, shadcn/ui via
  Base UI, `@supabase/ssr` client setup, ESLint config) is kept; the old
  route tree (`/leads`, `/board`, etc. — whatever exists under `src/app`) and
  old data-layer code (`src/lib/actions`, `src/lib/data`, `src/lib/types`)
  tied to the single-org schema are removed and rebuilt against the new
  schema.

## Tech stack

Adapted from the original spec's defaults to lean on the Supabase project
already configured in this repo, rather than introducing a parallel
Prisma/custom-auth/Redis stack:

- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
  — unchanged from the existing repo.
- **Backend**: Next.js Server Actions / Route Handlers — no separate service
  needed yet.
- **Database**: Supabase Postgres. Multi-tenancy via `organization_id` row
  scoping enforced with **Postgres RLS** (this is what the original spec's
  "RLS" requirement literally means — Supabase's RLS *is* Postgres RLS).
- **Data access**: typed Supabase client queries (`src/lib/data`,
  `src/lib/actions`, matching the existing repo's convention). No Prisma —
  avoids maintaining schema-of-truth in two places when Supabase already
  owns migrations, RLS, and can generate TS types from the DB schema.
- **Auth**: Supabase Auth — email/password + Google OAuth, session-based via
  `@supabase/ssr` cookies (already a dependency).
- **Background jobs**: not needed in Phase 0 (no sequences/webhooks yet).
  Deferred to the Sequences phase — choice between Supabase Edge
  Functions + `pg_cron` (stays inside Supabase, less infra) vs. BullMQ +
  Upstash Redis (heavier but more standard for high-volume delivery) will be
  made when that phase is designed.
- **File storage**: Supabase Storage (S3-compatible, supports signed
  expiring URLs) — deferred to the Content phase, no schema impact in Phase
  0.
- **Realtime**: Supabase Realtime (Postgres change feed over WebSockets) —
  will back "instant lead alerts" in a later phase; not exercised in Phase 0.
- **Mobile**: responsive web, mobile-first, PWA installability considered in
  the Polish phase.

## Data model

```sql
-- organizations: the tenant
organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text,                         -- free text, onboarding copy only
  plan_tier text not null default 'free' check (plan_tier in ('free','pro','ultimate')),
  logo_url text,
  primary_color text,
  created_at timestamptz not null default now()
)

-- profiles: one row per auth user, always belongs to exactly one org
profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  role text not null check (role in ('owner','admin','member')),
  display_name text not null,
  email text not null,
  created_at timestamptz not null default now()
)
```

Design notes:

- **One user → one org.** Nothing in the product spec requires a user to
  belong to multiple orgs (unlike, say, an agency-of-agencies tool). Keeping
  it 1:1 keeps RLS policies simple (`profiles.organization_id` is a direct
  lookup, no join table). Can be revisited later if a real need shows up —
  not designing for it speculatively now.
- **RLS on every tenant table.** Policy shape:
  ```sql
  using (organization_id = (select organization_id from profiles where id = auth.uid()))
  ```
  Applied to `organizations` (read-only, can only see your own) and
  `profiles` (can only see profiles in your own org) in Phase 0. Every table
  added in later phases (clients, sequences, etc.) follows the same pattern.
- **Auto-provisioning trigger**: signup needs to atomically create an
  `organizations` row and a `profiles` row (role `owner`) referencing the new
  `auth.users` row. Implemented as a Postgres function + trigger on
  `auth.users` insert, driven by metadata passed at signup (org name), rather
  than doing this as two separate client-side inserts that could partially
  fail.

## Auth & signup flow

- **Signup** = "Create your organization": a single form collecting org name
  + the user's name/email/password (or "Continue with Google"). On submit,
  Supabase Auth creates the `auth.users` row with org name in user metadata;
  the trigger above creates `organizations` + `profiles` (role `owner`)
  server-side.
- **Login**: standard email/password or Google OAuth, routes into
  `/welcome`.
- **No self-serve "join an org"** yet — team invites are Phase 5 (Team
  module), consistent with the original phase plan. For now, every signup
  creates a brand-new org.
- **Middleware** protects all routes except `/login` and `/signup`;
  unauthenticated requests redirect to `/login`.

## Nav shell

Matches Privyr's actual structure (7 tabs, not the 6 originally assumed —
Privyr has a "Welcome" home tab in addition to Clients/Content/Activities/
Team/Analytics/Automations):

- **Desktop (≥768px)**: horizontal top nav bar. Logo/wordmark on the far
  left, the 7 tabs with icon+label next to it, org avatar + dropdown (sign
  out) on the far right. Active tab indicated by color (teal/primary) and an
  underline, matching the reference screenshots.
- **Mobile (360px baseline)**: bottom tab bar with the 4 highest-frequency
  tabs (Welcome, Clients, Content, Activities) + a "More" tab that opens a
  sheet listing Team, Analytics, Automations.
- **Routes**: `/welcome`, `/clients`, `/content`, `/activities`, `/team`,
  `/analytics`, `/automations`. Every route except `/welcome` renders a
  placeholder "Coming in a later phase" empty state in Phase 0 — not a 404,
  and not fully unbuilt (the nav item is always visible, consistent with the
  product's own "never hide locked/unbuilt features" pattern).
- **`/welcome`**: a simple getting-started checklist UI (static content in
  Phase 0 — "Add your first client", "Invite your team", etc. — items don't
  need to be functional yet, just establish the page and pattern; they get
  wired to real actions as each feature ships in its own phase).

## Visual identity

- Primary action color: teal/cyan (buttons like "+ Add New Client", "Send
  Quick Response") — same role as Privyr's teal, own hex value.
- Accent: purple→blue gradient for promo/progress banners (the "Getting
  Started" banner on `/welcome`) — distinct gradient stops from Privyr's.
- Page chrome: light gray-lavender page background, white cards with soft
  borders/shadow, bold black page titles (~32px), gray uppercase
  letter-spaced labels for table headers and field labels.
- Tabs (sub-navigation within a module, e.g. future Clients tabs): underline
  style.
- Status/badges: colored rounded pills (matches Privyr's pattern of always
  surfacing status — connection state, sequence state — directly in the UI).
- Logo: simple original wordmark for Phase 0, e.g. styled text "Pipeline" —
  no custom icon/mark commissioned yet, not worth a design detour before any
  real functionality exists.

## Testing / acceptance criteria

- **Automated**: an integration test that signs up as Org A, signs up as Org
  B, and asserts Org A's session can never read Org B's `organizations` or
  `profiles` row via a direct Supabase query (not just checking the UI hides
  it). This is the explicit tenant-isolation test the original product spec
  calls out as a non-functional requirement — worth proving now, while the
  schema is at its simplest, before more tables build on top of it.
- **Manual**: signup creates an org + owner profile, login/logout works, all
  7 nav routes render (their real content or the placeholder) at both a
  desktop width and a 360px mobile width, and the mobile "More" sheet opens
  and lists the overflow tabs.

## Out of scope for Phase 0

Deferred to their respective later phases per the original 8-phase plan:
subteams, team invites, plan-limit enforcement, branding upload UI, pipeline
stages, custom fields, any real Clients/Content/Activities/Team/Analytics/
Automations content, background jobs, file storage, realtime alerts, PWA
manifest.
