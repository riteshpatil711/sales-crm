# Sales Tracker CRM — Design Spec

Date: 2026-07-19
Status: Approved, proceeding to implementation

## 1. Purpose & Scope

An internal CRM for a sales team (setters + closers) that tracks leads through a fixed
pipeline from first contact to Won/Lost, with money/commission math and team-performance
visibility. Nothing is entered twice — every downstream metric (dashboard, projection)
is computed from the lead cards and daily activity logs, never duplicated.

**Explicitly out of scope for this build** (see §7 Gap Analysis): WhatsApp/SMS outreach
automation, nurture sequences, an AI chat agent, ad-platform lead-source integrations
(Meta/Google forms), content template libraries, and subscription/paywall gating. Those
belong to a different product category (pre-conversion lead engagement/outreach) and are
not part of this internal pipeline tracker. If the user later wants these unified into
one product, that's a separate scoping conversation.

## 2. Tech Stack

- **Frontend:** Next.js (React) + TypeScript, Tailwind CSS + shadcn/ui, `@dnd-kit` for
  Kanban drag-and-drop, Recharts for charts.
- **Backend:** Next.js API routes (single deployable app).
- **Database + Auth:** Supabase (Postgres + built-in email/password auth).
- **Hosting:** Vercel (app) + Supabase (DB/auth), both deployed by the assistant.

## 3. Roles & Auth

- Email/password login via Supabase Auth.
- Two roles: `admin` (manages revenue goals, commission defaults, source list, user
  accounts, sees all reps' data) and `rep` (creates/edits leads, sees dashboard, cannot
  edit settings or other reps' commission rates).
- Each `rep` also has a `rep_type`: `setter` or `closer`. The Setter Name / Closer Name
  fields on a lead card are dropdowns populated from the roster (not free text), so
  dashboard metrics link directly to a rep's account without name-typo fragmentation.

## 4. Data Model

```
users
  id, email, name, role (admin|rep), rep_type (setter|closer|null), created_at

leads
  id, lead_name, company, email, phone, source (enum, admin-editable list,
    default: Referral/Paid Ads/Organic Social/Cold Outbound/Website/Other),
  setter_id -> users, closer_id -> users,
  status (enum: new|proposal|deposit|follow_up_ongoing|meeting_follow_up|won|lost),
  date_created, first_contact_at, date_meeting_booked, date_of_meeting,
  meeting_status (show|no_show|rescheduled_by_us|rescheduled_by_them|cancel|dq),
  offer_made (bool), sale_type (one_call|follow_up|null),
  loss_reason (price|timing|partner_spouse|competitor|ghosted|not_qualified|null,
    required when status = lost),
  deposit_amount, total_deal_value, cash_collected, date_paid_in_full,
  refund_amount, commission_pct,
  -- earnings is NOT stored; computed as (revenue - refunds) * commission_pct on read
  last_touch_date,
  created_at, updated_at

lead_activities        -- polymorphic timeline per lead (adopted from gap analysis)
  id, lead_id -> leads, type (call|message|meeting|note|system),
  body, actor_id -> users, occurred_at, created_at
  -- "Last Touch Date" on the lead is derived from the latest lead_activities row
  --   (call/message/meeting types only), not hand-entered separately

daily_activity          -- per-setter daily input, feeds setter metrics
  id, setter_id -> users, activity_date,
  dials_dms_sent, conversations, created_at

settings
  id (singleton row), revenue_goal_monthly, default_commission_pct,
  lead_sources (text[]), updated_at
```

Rationale for `lead_activities`: your original spec only had a single `Last Touch Date`
field. Adding a lightweight typed timeline (gap-analysis item #2) costs little now,
directly strengthens the "no follow-up forgotten" goal, and makes the aging-flag logic
self-explanatory (red flag = latest `lead_activities` row for this lead is 7+ days old).

## 5. View 1 — Kanban Board

- Columns (fixed, matches original spec — see §7 on why these are NOT
  user-customizable): New, Proposal, Deposit, Follow-Up Ongoing, Meeting Follow-Up,
  Won, Lost. Won/Lost render as two separate terminal columns.
- **Card face** (detailed level, per your selection): Lead Name, red aging dot if
  applicable, Company · Source, Email · Phone, Meeting Status badge, Deposit/Total
  Deal Value, Setter → Closer initials, "Nd since touch".
- **Drag-and-drop** updates `status` directly.
  - Drop into **Lost** → modal requires Loss Reason before the move commits
    (confirm-before-cost-action pattern, gap-analysis item #3 — nothing about money
    is silently changed).
  - Drop into **Won** → modal prompts for Cash Collected / Date Paid in Full if not
    already filled; everything else stays as already entered.
- **Click a card** → detail drawer (modal-first editing, gap-analysis item #4) with
  every field grouped: Contact, Dates, Meeting Status, Call Outcome, Money,
  Follow-Up Tracking (activity timeline + "Add Activity" quick-launcher: Call /
  Message / Meeting / Note). Earnings recalculates live as money fields change.
  Fields are edited inline via a kebab menu per field, not a single global edit mode.
- **Red-flag highlighting** (in-app only, no external alerts — confirmed):
  - Follow-Up Ongoing card untouched (no `lead_activities` row) 7+ days.
  - Booking Lag > 4 days (`date_meeting_booked` → `date_of_meeting`).
  - Deposit unpaid 14+ days (`deposit_amount` set, `date_paid_in_full` null,
    14+ days since deposit).
- Empty column state: icon + one-line hint (e.g., "No leads in Deposit yet").

## 6. View 2 — Lead Log

Sortable/filterable table over the same `leads` rows as the board — same fields as
columns, filter by status/rep/source/date range, no separate data entry surface.

## 7. View 3 — Visibility Dashboard

Privyr-style layout, confirmed against your live Team Dashboard and Analytics tab:

- Global filter bar: Rep, Source, Date Range — applies to the whole page.
- **Overview** row: KPI tiles (Revenue Goal % complete, Deals Won, Follow-Ups Aging
  count, etc.) — mirrors the big-number-tile row pattern from your Team Dashboard.
- **Setters** section (widget cards): Dials/DMs + Conversations (from `daily_activity`,
  simple daily input form), Conversations→Booked %, Speed to Lead (avg minutes
  `date_created`→`first_contact_at`), Booking Lag, Calls Scheduled/Taken/Declines/
  Cancels/No-Shows, Show-Up Rate %, DQ Rate.
- **Closers** section: Offer Rate %, Close Rate % (of calls taken) and Close Rate on
  Offers, 1-Call vs Follow-Up Sales, Avg Deal Size, Revenue Per Call Taken, Loss
  Reason breakdown (pie chart), Follow-Up Aging count.
- **Money** section: Deposits/Total Sales/Revenue/Cash Collected, Deposit→Paid-in-Full
  Conversion % + avg Days to Collect, Refunds/Clawbacks total, Net Revenue, Revenue
  Goal (admin-editable) + Goal Completion %, Commissions Earned per rep (net of
  clawbacks).
- Each widget card: icon+title header, own optional filter chip, chart/table body —
  matches the Privyr widget-card visual language you pointed me to.
- Empty state per widget if no data in the selected range.

## 8. Projection Module

Separate top-level view. Forecasts current calendar month only.

- **Inputs:** meetings already on the calendar for the rest of the month (status not
  yet resolved), trailing rolling rates (show-up rate, offer rate, close rate on
  offers, avg deal size).
- **Expected case:** trailing-30-day average rates applied to remaining scheduled
  meetings, plus revenue/cash already secured this month (Won deals).
- **Best case:** best single trailing week's rates in the last 30 days.
- **Worst case:** worst single trailing week's rates in the last 30 days.
- Cash projection uses the same logic applied to Deposit→Paid-in-Full conversion %
  and average Days to Collect, for deals not yet fully paid.
- Red-flag styling reused: booking lag, follow-up aging, unpaid-deposit thresholds
  called out directly on this view too, since they're leak indicators for the forecast.

## 9. Adopted UI/UX Patterns (from Privyr gap analysis)

Adopted now (§9a) vs. deferred (§9b), per the prioritization agreed in chat:

**9a — adopted:**
1. Polymorphic per-lead activity timeline (§4, `lead_activities`).
2. Confirm-before-cost-action modals on Won/Lost transitions.
3. Modal-first editing with kebab-menu inline field edits.
4. Empty states with icon + hint on every list/column.
5. Status/quality badges (aging flags, meeting-status badges).

**9b — explicitly deferred (not built in this pass):**
- Fully user-customizable pipeline stages — the original spec's 7 stages carry
  specific per-stage business logic (required Loss Reason on Lost, aging flag only
  on Follow-Up Ongoing, Won-transition prompts). Making stages arbitrary would mean
  turning that logic into a configurable rule system, which is real added complexity
  for a team whose process is already fixed. Revisit only if the sales process itself
  changes.
- Sequences/automation rule engine, WhatsApp Business API + AI chat agent, Content
  Template library, Lead Source ad-platform integrations, duplicate-lead merging,
  round-robin assignment engine — all belong to the lead-engagement product category
  called out as out-of-scope in §1.
- Subscription paywall / usage-credit UI — not applicable to an internal tool.

## 10. Deployment

Assistant sets up and deploys: Supabase project (DB + Auth), Vercel project (app),
environment variables wired between them. Team accesses via the deployed URL with
their own login.
