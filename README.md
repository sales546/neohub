# NeoHub

Marketing site, blog and admin panel for NeoHub coworking (Next.js 16, Supabase, Vercel).

## Run

```bash
npm install
npm run dev
```

## Environment (`.env.local`)

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Blog, testimonials, lead form, admin login |
| `SUPABASE_SERVICE_ROLE_KEY` | `scripts/` only (admin creation, blog upserts) |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs |
| `LEADS_WEBHOOK_URL`, `LEAD_IP_HASH_SALT` | Lead notifications, IP hashing |
| `GSC_PROPERTY`, `GSC_SERVICE_ACCOUNT_JSON` | Search Console data on `/admin/growth` |
| `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_CLARITY_ID`, `NEXT_PUBLIC_GOOGLE_VERIFICATION`, `NEXT_PUBLIC_BING_VERIFICATION` | Analytics and site verification |

Without the Supabase keys the site renders from seed data, but the lead form returns 503 and `/admin` is unusable.

## Scripts

- `npm run admin:create`: create an admin user
- `npm run blog:upsert` / `blog:seed-sql`: push seed posts to Supabase / generate seed SQL
- `npm run indexnow`: submit URLs to IndexNow

Database migrations live in `supabase/migrations/`.
