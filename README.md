# Overspend

**Find out how much you're overpaying for LLM APIs.**

Overspend is a free tool for the engineer or founder who owns their team's LLM bill. Describe your workload in plain English (or fill in a short form) and it shows which cheaper models meet your quality bar for each task, which pricing levers you're missing (caching, batch, routing) and what it adds up to over a year. Every number comes from deterministic code and official list prices; the AI only helps fill in the form.

> Built for the Credex Web Development Intern assignment (Round 1). Meterline is the fictional company from the brief.

**Live:** https://overspend-llm-cost-optimizer.vercel.app · **Demo video:** [watch the 3-minute walkthrough](demo.mp4)

**Lighthouse (mobile, live URL, 25 Dec 2026):** Performance 100 · Accessibility 100 · Best Practices 100 ([PageSpeed Insights report](https://pagespeed.web.dev/analysis/https-overspend-llm-cost-optimizer-vercel-app/ymuzoeazjxap2ecz8r8a2x?form_factor=mobile))

## Screenshots

| Results: the headline numbers and the Meterline offer | Where the savings come from, per lever and per workload |
|---|---|
| ![Results page with $36,247 a year in savings](docs/screenshots/results.png) | ![Lever chart and top-3 model comparison](docs/screenshots/breakdown.png) |

| The public share page | Link preview image | Comparison on a phone |
|---|---|---|
| ![Public shared report](docs/screenshots/share-page.png) | ![Open Graph image showing the savings](docs/screenshots/og-image.png) | ![Mobile comparison table with trade-offs](docs/screenshots/mobile-comparison.png) |

## Quick start

### Run it locally

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:3000
```

Then, in your Supabase project, open **SQL Editor**, paste [`supabase/schema.sql`](supabase/schema.sql) and run it. It's safe to run again.

The calculator itself needs no keys. The AI helper, share links and emails each need their variables, and show a clear message if they're missing.

### Test

```bash
npm test            # 100+ Vitest tests, see TESTS.md
npm run lint
npm run typecheck
```

### Deploy to Vercel

1. Import this GitHub repo in Vercel. The Next.js settings are detected automatically.
2. Add the environment variables below for **Production**.
3. Deploy, then set `NEXT_PUBLIC_SITE_URL` to the production URL and redeploy, so emails, share links and preview images use it.
4. In GitHub, go to **Settings → Secrets and variables → Actions → Variables** and add `SITE_URL` with the same URL. The daily [keep-alive job](.github/workflows/keep-alive.yml) uses it so the free Supabase project doesn't pause.

### Environment variables

| Variable | Needed for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Links and previews | Your live URL. Falls back to the Vercel production domain if unset. |
| `IP_HASH_SALT` | All APIs | Random string, at least 16 characters. IPs are only stored as salted hashes. |
| `GEMINI_API_KEY` | AI helper | Use a billing-enabled (paid tier) key in production. |
| `GEMINI_MODEL` | AI helper | `gemini-3.5-flash-lite` (see PROMPTS.md for why not 3.8 Flash) |
| `INTAKE_ENABLED` | AI helper | `false` switches the AI off without a deploy. Default `true`. |
| `LLM_DAILY_CAP_USD` | AI helper | Hard daily spend cap. Default `2`. |
| `INTAKE_MAX_CHARS` | AI helper | Default `2000`. |
| `SUPABASE_URL` | Share links, emails, AI limits | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Share links, emails, AI limits | Server-only secret, never sent to the browser. |
| `RESEND_API_KEY` | Emails | Without it, leads are still saved and the page shows the link. |
| `EMAIL_FROM` | Emails | An address on a domain verified in Resend. |
| `RATE_LIMIT_INTAKE_PER_HOUR` | AI helper | Per IP. Default `10`. |
| `RATE_LIMIT_REPORTS_PER_HOUR` | Share links | Per IP. Default `30`. |
| `RATE_LIMIT_LEADS_PER_HOUR` | Emails | Per IP. Default `5`. |

## Decisions

**1. The AI fills in the form; it never does the maths.** The LLM turns a sentence into workload lines, the visitor checks them (inferred values are marked), and plain TypeScript does every calculation. *Trade-off:* one extra click compared with "paste a sentence, get an answer". In exchange the numbers are testable and repeatable, and the tool still works with the AI switched off.

**2. The cost engine runs in the browser.** Results appear instantly, each calculation costs us nothing, and nothing leaves the visitor's browser until they choose to save. *Trade-off:* the price table ships in the page (it's public data anyway), and shared reports run the same engine a second time on the server.

**3. Share links store the inputs, not the results.** A report is saved as its workload lines and recomputed with current prices every time it's shown. *Trade-off:* an old link's numbers can change after a provider changes prices, so the page says "Figures use today's prices". In exchange, fixing a price fixes every report, and stale savings never circulate.

**4. Cautious assumptions, even when the headline gets smaller.** A 90% cache-hit rate, 30% of requests routed, no caching under 1,024 tokens, staying with your provider if it's within 10% of the cheapest option, and routing only when it saves at least 10% (see COST_ENGINE.md). *Trade-off:* we sometimes understate savings. The person reading is an engineer who will check one number; if that number is inflated, they won't trust the rest, and Meterline's sales call starts from that trust.

**5. The spend cap is enforced inside Postgres.** A single locked SQL function checks the per-IP limit and the daily cap and records the call in one step. *Trade-off:* one more database object to deploy and explain. But when we attacked it, the first version (check, then insert from app code) let 400 simultaneous calls through, $6.96 against a $2 cap. A provider budget alert only fires after the money is spent.

## Docs

| File | What's in it |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System diagram, data flow, stack choice, cost and abuse controls, security testing, scaling to 10,000 reports a day |
| [COST_ENGINE.md](COST_ENGINE.md) | Lever order, formulas, assumptions and a worked example |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Every price, its official source and the date it was checked |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Quality tiers per task type, with sources and judgment calls |
| [PROMPTS.md](PROMPTS.md) | The AI intake prompt, why each rule exists, and its test log |
| [TESTS.md](TESTS.md) | Every automated test and how to run it |
| [GTM.md](GTM.md) | Target user, channels and the plan for the first 100 users |
| [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) | Customer value, CAC by channel, conversion rates, the path to $1M ARR |
| [METRICS.md](METRICS.md) | North Star, input metrics and what would change our direction |
| [LANDING_COPY.md](LANDING_COPY.md) | Hero, CTA, mocked social proof and FAQ |
| [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Notes from three conversations with people who pay for LLM APIs |
| [BUILD_LOG.md](BUILD_LOG.md) · [RETRO.md](RETRO.md) | Day-by-day log and the end-of-week retrospective |
| [supabase/schema.sql](supabase/schema.sql) | Tables, the spend-cap function and row level security |

## Code layout

| Folder | What's there |
|---|---|
| `src/lib/engine/` | The cost engine: prices × tokens, the four levers, recommendations |
| `src/lib/pricing/`, `src/lib/tiers/` | The price table and quality tiers |
| `src/lib/intake/` | The Gemini call, prompt, output validation and fallback |
| `src/lib/reports/`, `src/lib/leads/`, `src/lib/email/` | Saving reports, capturing leads, email templates |
| `src/lib/db/`, `src/lib/abuse/` | Supabase stores, rate limits, body limits, IP hashing |
| `src/app/` | Pages (`/`, `/r/[slug]`), API routes and the OG images |
| `src/components/` | The form, results page and share panel |
