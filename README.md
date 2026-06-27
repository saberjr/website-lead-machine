# Website Lead Machine

Lead-gen CRM that finds local businesses **without a website** (GCC / EU / USA / Canada), classifies them, and routes each to the best outreach channel (email / FB-IG DM / WhatsApp). Built from `website-lead-machine-spec.md`.

## Stack
Next.js 16 (App Router) · Tailwind v4 · shadcn/ui · Supabase (Postgres + Auth) · Apify (Google Maps) · Resend (email).

## Setup
```bash
npm install
cp .env.example .env.local   # fill in values (see below)
npm run dev                  # http://localhost:3000
```

### Environment (`.env.local`)
| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client |
| `SUPABASE_SERVICE_ROLE_KEY` | Webhook + cron ingest (no user session). Get from Supabase → API |
| `APIFY_TOKEN` | Apify (free tier). `APIFY_ACTOR_ID` defaults to `compass/crawler-google-places` |
| `RESEND_API_KEY` / `EMAIL_FROM` | Email send. **Must be a verified domain** — gmail.com is rejected |
| `EMAIL_SENDER_ADDRESS` | Physical postal address for the CAN-SPAM footer (required to be compliant) |
| `CRON_SECRET` | Auth for `/api/cron/sync` when called manually |

## How it works
- **Scrape** → `Start New Scrape` inserts a `scrapes` row and starts an Apify run async.
- **Ingest** → results are classified into buckets (no_website / social_only / has_website, spec §3), routed to a channel (spec §2 + region rules §7), deduped on `(business_name, address)`, and written to `leads`.
  - **Local**: `ScrapeSync` auto-polls every 20s (+ manual Sync button).
  - **Prod**: Apify webhook `/api/webhooks/apify` + hourly Vercel Cron `/api/cron/sync` (both need `SUPABASE_SERVICE_ROLE_KEY`).
- **Outreach** (both modes):
  - *Manual* — Copy message / WhatsApp deep link / Email draft / open social, then **Mark contacted** (logs to `outreach`).
  - *Auto* — **Send via Resend** (sends + logs + marks contacted). Strict regions (GDPR/CASL) confirm first.
- **Templates** — `no_website_{en,fr,ar}` + `outdated_website_en`, auto-picked by bucket + market language; editable in-app (Templates dialog). Placeholders: `[Business Name] [City] [Category] [Website] [Your Name]`.
- **Export** — `Export CSV` (`/api/export/leads`).

## Deploy (Vercel)
1. Push to GitHub, import in Vercel.
2. Add all env vars (set `NEXT_PUBLIC_APP_URL` to the prod https URL so the Apify webhook is attached).
3. `vercel.json` registers the cron (hobby plan = daily; Pro allows more frequent).

## Before sending real email
1. Verify a domain at <https://resend.com/domains>, set `EMAIL_FROM` to an address on it.
2. Set `EMAIL_SENDER_ADDRESS` to your real postal address.

> Outreach laws differ by market (CAN-SPAM / GDPR / CASL). This app surfaces a per-country compliance badge; verify current rules before sending at scale. Not legal advice.
