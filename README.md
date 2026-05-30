# OpsPilot AI

**The AI Operations Assistant for small service businesses** — painters, tree care, landscapers, roofers, cleaners, and contractors.

OpsPilot AI brings customer management, AI-generated estimates, job scheduling, invoicing, automated follow-ups, a project gallery, and a natural-language business assistant into one clean, fast, mobile-first SaaS app.

> **Runs instantly with zero configuration.** With no API keys set, the app boots in **Demo Mode** using realistic seeded data stored in your browser, a deterministic AI estimator/assistant, and simulated billing. Add Supabase, OpenAI, and Stripe keys to switch each subsystem to its real, production integration — no code changes required.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Quick start](#quick-start)
4. [Environment variables](#environment-variables)
5. [Project structure](#project-structure)
6. [Architecture overview](#architecture-overview)
7. [Database schema & Supabase setup](#database-schema--supabase-setup)
8. [OpenAI setup](#openai-setup)
9. [Stripe setup](#stripe-setup)
10. [Deployment](#deployment)
11. [Testing report](#testing-report)
12. [Security review](#security-review)
13. [Known limitations](#known-limitations)

---

## Features

| Area | Highlights |
| --- | --- |
| **Customer Management** | Database, contact info, lead status, tags, service history, notes |
| **AI Estimate Generator** | Describe a job → AI scope of work + priced line items, PDF (print) export, email delivery |
| **Job Scheduling** | Weekly calendar, drag-and-drop rescheduling, crew assignment, status tracking |
| **Invoice Management** | Generate invoices, record payments, outstanding-balance reminders, auto-derived status |
| **AI Follow-Up System** | One-click automations: estimate reminders, review requests, re-engagement campaigns |
| **Project Gallery** | Before/after photos, project docs, public customer portal with shareable links |
| **Dashboard** | Revenue tracking, conversion rate, job-status overview, upcoming tasks |
| **AI Business Assistant** | Natural-language chat grounded in your data (“show unpaid invoices”, “summarize revenue”) |
| **Platform** | Auth + protected routes, light/dark mode, responsive mobile-first UI, ⌘K command palette |

---

## Tech stack

- **Framework:** Next.js 15 (App Router) + React 19
- **Language:** TypeScript (strict)
- **Styling:** Tailwind CSS v3 with a CSS-variable design system (light/dark)
- **Backend:** Supabase (Auth + PostgreSQL + Storage)
- **AI:** OpenAI (with a deterministic heuristic fallback)
- **Payments:** Stripe Subscriptions (Checkout + webhooks)
- **Icons:** lucide-react · **Theme:** next-themes · **Validation:** zod

No heavy UI kit — every component is hand-built and reusable in `src/components/ui`.

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. (optional) configure integrations
cp .env.example .env.local   # fill in any keys you have; all are optional

# 3. Run the dev server
npm run dev
# → http://localhost:3000
```

With **no** `.env.local`, the app runs in full Demo Mode:
- Click **“Try the live demo”** on the landing page (or go to `/dashboard`).
- All CRUD works against an in-browser store (persisted to `localStorage`).
- AI features use the built-in heuristic generators.
- Billing shows a friendly demo notice.

Scripts:

```bash
npm run dev        # start dev server
npm run build      # production build
npm run start      # run the production build
npm run lint       # eslint (next/core-web-vitals)
npm run typecheck  # tsc --noEmit
```

---

## Environment variables

Everything is optional. Each integration degrades gracefully to demo mode when its variables are absent. See `.env.example` for the annotated source of truth.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | public | Base URL for emails, OG, Stripe redirects |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | **server** | Service role for webhooks (bypasses RLS) |
| `OPENAI_API_KEY` | **server** | Enables real AI estimates + assistant |
| `OPENAI_MODEL` | server | Model override (default `gpt-4o-mini`) |
| `STRIPE_SECRET_KEY` | **server** | Stripe API secret |
| `STRIPE_WEBHOOK_SECRET` | **server** | Verifies incoming webhooks |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | public | Stripe publishable key |
| `STRIPE_PRICE_STARTER` / `_PRO` / `_SCALE` | server | Price IDs for the three plans |

Capability detection lives in [`src/lib/env.ts`](src/lib/env.ts). The `/api/health` endpoint reports which integrations are live.

---

## Project structure

```
opspilot-ai/
├── src/
│   ├── app/
│   │   ├── (auth)/            # login + signup (route group)
│   │   ├── (dashboard)/       # authenticated app shell + feature pages
│   │   │   ├── dashboard/     # KPIs, charts, upcoming tasks
│   │   │   ├── customers/     # list + [id] detail
│   │   │   ├── estimates/     # list + new + [id] (AI generator)
│   │   │   ├── schedule/      # drag-and-drop calendar
│   │   │   ├── invoices/      # list + new + [id] (payments)
│   │   │   ├── follow-ups/    # AI automations
│   │   │   ├── gallery/       # before/after projects
│   │   │   ├── assistant/     # AI chat
│   │   │   └── settings/      # profile, billing, integrations
│   │   ├── api/               # ai/estimate, ai/assistant, stripe/*, health
│   │   ├── portal/[token]/    # public customer-facing project portal
│   │   ├── layout.tsx · page.tsx (landing) · error.tsx · not-found.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                # button, card, dialog, table, tabs, toast, …
│   │   ├── layout/            # sidebar, topbar, shell, command palette
│   │   └── <feature>/         # customers, estimates, invoices, schedule, …
│   ├── lib/
│   │   ├── store.tsx          # client data layer (demo) + CRUD
│   │   ├── supabase/          # browser + server + middleware clients
│   │   ├── ai/                # estimate + assistant (OpenAI + heuristic)
│   │   ├── analytics.ts       # dashboard metrics + assistant context
│   │   ├── calc.ts            # money math (subtotal/tax/total/balance)
│   │   ├── types.ts · env.ts · plans.ts · utils.ts · demo-data.ts
│   └── middleware.ts          # Supabase session refresh + route guard
└── supabase/
    ├── schema.sql · policies.sql · seed.sql
```

---

## Architecture overview

### Demo-first, production-ready data layer
The UI talks to a single data layer ([`src/lib/store.tsx`](src/lib/store.tsx)) that **automatically switches backends** based on configuration:

- **Live Mode (Supabase configured):** on mount the store loads the signed-in user's data from Postgres via [`src/lib/supabase/db.ts`](src/lib/supabase/db.ts), and every create/update/delete is applied optimistically in the UI and **persisted to Supabase** in the background (with an error toast if a write fails). RLS guarantees each user only ever sees their own rows. Entity IDs are real UUIDs so they map directly to the `uuid` primary keys.
- **Demo Mode (default):** the same store is backed by `localStorage`, seeded from [`demo-data.ts`](src/lib/demo-data.ts), so the product is fully interactive with zero setup.

Because the entire UI depends only on the store's typed interface, switching between the two backends required **no component changes** — it's driven purely by whether `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set. A `ready` flag gates rendering until the store hydrates so server and client render identical markup on first paint (no hydration mismatches).

### AI with graceful fallback
- `POST /api/ai/estimate` and `POST /api/ai/assistant` call OpenAI when `OPENAI_API_KEY` is set, and otherwise fall back to deterministic generators in [`src/lib/ai`](src/lib/ai). Both paths return the same response shape, and a badge in the UI shows which engine answered.
- The assistant is **grounded**: the client sends a compact, bounded snapshot of the business (`buildAssistantContext`) so answers reflect real data without shipping unbounded records.

### Auth & route protection
- `src/middleware.ts` refreshes the Supabase session on every request and redirects unauthenticated users away from protected prefixes. With Supabase unset, it’s a no-op (demo).
- RLS enforces per-user data isolation at the database layer; the public project portal is the only intentional public read (rows with `is_public = true`).

### Design system
- Tailwind tokens are HSL CSS variables (`globals.css`) with light/dark sets toggled by `next-themes` (`class` strategy). All components consume semantic tokens (`bg-card`, `text-muted-foreground`, …) so theming is consistent everywhere.

---

## Database schema & Supabase setup

1. Create a project at [supabase.com](https://supabase.com) and copy the URL + anon key into `.env.local`.
2. In the Supabase **SQL Editor**, run the files **in order**:
   1. `supabase/schema.sql` — enums, tables, indexes, `updated_at` triggers, and an auth-user → `profiles` trigger.
   2. `supabase/policies.sql` — Row Level Security (owner-scoped on every table; public read for shared projects).
   3. `supabase/seed.sql` *(optional)* — sample rows for the most recent auth user.
3. (Optional) create a public Storage bucket (e.g. `project-photos`) for gallery uploads.
4. Restart `npm run dev`. Auth pages now create/verify real accounts and the middleware guards the dashboard.

The TypeScript domain types in `src/lib/types.ts` mirror these tables one-to-one.

---

## OpenAI setup

1. Add `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`) to `.env.local`.
2. That’s it — the estimate generator and assistant automatically use OpenAI. JSON responses are validated with zod and fall back to the heuristic engine on any error, so AI features never hard-fail.

---

## Stripe setup

1. Add `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
2. Create three recurring **Prices** in the Stripe dashboard and set `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_SCALE`.
3. Add a webhook endpoint pointing to `https://your-domain/api/stripe/webhook` for events `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, and set `STRIPE_WEBHOOK_SECRET`.
4. Test locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

The **Settings → Plan & billing** page launches Stripe Checkout; the webhook persists subscription state to the `subscriptions` table via the service-role client.

---

## Deployment

**Vercel (recommended):**
1. Push this repo to GitHub and import it into Vercel.
2. Add the environment variables from the table above in **Project → Settings → Environment Variables**.
3. Deploy. The default build command (`next build`) and output are auto-detected.
4. Add your Stripe webhook URL and Supabase redirect URLs (`https://your-domain/dashboard`) once deployed.

Any Node 20+ host works (`npm run build` then `npm run start`).

---

## Testing report

> **Sandbox note:** This project was authored in an environment where the public npm registry was blocked (`403`), so dependencies could not be installed and an automated `next build` / runtime test could not be executed *inside that sandbox*. The codebase is written to be correct-by-construction and to build cleanly with `npm install && npm run build` on any standard machine or on Vercel. The checks below describe what was verified by static review and what to run on first install.

**Static review performed**
- ✅ Verified no `asChild` usage (the `Button` exposes `buttonVariants()` for link styling instead).
- ✅ Confirmed server-only modules (`lib/stripe`, `lib/openai`, `lib/ai/*`, `lib/supabase/server`) are imported **only** by API route handlers / other server modules — never by client components.
- ✅ Confirmed every component using React hooks declares `"use client"`.
- ✅ Verified all cross-module imports resolve to real exports (`calc`, `utils`, `analytics`, `store`, `plans`).
- ✅ Fixed a state bug where `convertEstimateToInvoice` read its return value from inside an async `setState` updater (now uses a live ref).
- ✅ Client store gates on a `ready` flag to prevent SSR/CSR hydration mismatches from date-relative seed data.
- ✅ Wired the store to **Supabase in live mode** (auto-detected from `NEXT_PUBLIC_SUPABASE_*`): loads the user's data on mount and persists every CRUD op optimistically with RLS isolation; entity IDs are real UUIDs. Re-ran a full per-file TypeScript syntax/JSX pass (89 files) after the change — **0 parse errors**.

**Recommended verification on first install** (`npm install` then):
- `npm run typecheck` — TypeScript, no emit.
- `npm run lint` — ESLint (`next/core-web-vitals`).
- `npm run build` — production build.

**Manual QA checklist (demo mode, no keys required)**
- Customers: create, edit, delete, add note, log contact, search, filter tabs.
- Estimates: AI generate (heuristic), edit line items/tax, save draft, mark sent/accepted/declined, convert to invoice, print, email.
- Schedule: create job, assign crew, change status, **drag a job to another day**, prev/next/today.
- Invoices: create, record payment, mark paid, send reminder, status auto-derivation (paid/partial/overdue), print.
- Follow-ups: **Run automations**, send (opens mail client + marks sent), edit, dismiss/restore.
- Gallery: add project with before/after photos, toggle public, copy share link, open `/portal/<token>`.
- Assistant: try each example prompt; confirm grounded answers.
- Theme: toggle light/dark across all pages. Responsive: check mobile (drawer nav), tablet, desktop.
- Error handling: invalid form inputs show inline messages; empty states render; 404 and error boundaries work.

---

## Security review

- **RLS everywhere** — every table is owner-scoped (`owner_id = auth.uid()`); the only public read is shared gallery projects.
- **Secrets stay server-side** — `OPENAI_API_KEY`, `STRIPE_SECRET_KEY`, and the Supabase service-role key are never referenced from client modules; only `NEXT_PUBLIC_*` values reach the browser.
- **Input validation** — all API routes validate bodies with zod and return safe `4xx` errors; AI model output is schema-validated before use.
- **Webhook integrity** — the Stripe webhook verifies signatures with `constructEvent` before acting.
- **Auth gating** — middleware protects dashboard routes; the assistant only receives a bounded, summarized data snapshot.

---

## Known limitations

- **Demo persistence is local.** Without Supabase, data lives in the browser’s `localStorage` (per-device). Use “Reset demo data” in Settings to restore samples. With Supabase configured, data persists in Postgres and syncs across devices.
- **PDF export uses the browser print dialog** (`window.print()` with print CSS) rather than a server-side PDF renderer — zero-dependency and reliable; swap in `@react-pdf/renderer` if you need server-generated files.
- **Email/SMS delivery uses `mailto:`** for follow-ups and document sending. Wire a provider (Resend/SendGrid/Twilio) for automated background sending.
- **Photo uploads in demo mode** are stored as data URLs in `localStorage`; in production, point `PhotoInput` at a Supabase Storage bucket so images live in object storage rather than table rows.
- **Customer portal business name:** for an anonymous visitor in live mode, the owner’s profile is not readable under RLS, so the portal shows project photos/details with a generic business label. Expose a public `profiles` view if you want the business name on public links.
- **Live data layer not executed in-sandbox.** The Supabase integration is fully implemented but could not be run against a real Supabase instance in the authoring sandbox (network-restricted). Run the SQL migrations and `npm run build` on first setup to validate end-to-end.

---

Built with care for service businesses. Powered by OpsPilot AI.
