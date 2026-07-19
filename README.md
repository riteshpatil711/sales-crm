# Sales Tracker CRM

Internal pipeline tracker for setters and closers — Kanban board, Lead Log,
Visibility Dashboard, and a Projection module. See
[`docs/superpowers/specs/2026-07-19-sales-tracker-crm-design.md`](docs/superpowers/specs/2026-07-19-sales-tracker-crm-design.md)
for the full design and scope decisions.

## Stack

Next.js (App Router) + TypeScript + Tailwind + shadcn/ui (Base UI), Supabase
(Postgres + Auth), Recharts, @dnd-kit.

## One-time setup (you'll need to do this part — it requires your own accounts)

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is fine).
2. **Run the schema:** in the Supabase SQL Editor, paste and run
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
   (Or, if you have the Supabase CLI logged in: `supabase login`, then
   `supabase link --project-ref <your-ref>` and `supabase db push` from this
   directory.)
3. **Get your project's API keys**: Project Settings → API. You need:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (keep this secret — it's
     only used server-side, to create teammate logins from Settings → Team)
4. **Create the first admin account** (there's no self-signup — accounts are
   created from inside the app, which needs one admin to exist first):
   - In the Supabase dashboard: Authentication → Users → Add user. Set an
     email and password, and check "Auto Confirm User".
   - Copy the new user's UUID, then in the SQL Editor run:
     ```sql
     insert into public.users (id, email, name, role)
     values ('<paste-uuid>', '<the email you used>', 'Your Name', 'admin');
     ```
   - From then on, that admin can add the rest of the team from
     Settings → Team inside the app — no more manual SQL needed.
5. Fill in `.env.local` (copy from `.env.local.example`) with the three
   values from step 3.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000 (or whichever port you pass with `--port`).

## Deploying

```bash
npx vercel login    # opens a browser to authenticate your Vercel account
npx vercel link
npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
npx vercel env add SUPABASE_SERVICE_ROLE_KEY production
npx vercel --prod
```

`vercel login` has to be run by you interactively (it opens a browser to your
own Vercel account) — this isn't something that can be scripted end-to-end.
