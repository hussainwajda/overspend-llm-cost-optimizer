# Architecture

Overspend is one Next.js app on Vercel, backed by Supabase (Postgres), with Gemini for the plain-English intake and Resend for email. The cost engine is plain TypeScript that runs in the visitor's browser, and again on the server for shared reports. No number on the results page comes from an LLM.

## System diagram

```mermaid
flowchart LR
  subgraph Browser
    Box["Plain-English box"]
    Form["Workload form<br/>(saved in localStorage)"]
    Engine["Cost engine<br/>src/lib/engine"]
    Results["Results page"]
  end

  subgraph Vercel["Vercel: Next.js 16"]
    Intake["POST /api/intake"]
    Reports["POST /api/reports"]
    Leads["POST /api/leads"]
    Share["/r/[slug] page<br/>+ OG and X card images"]
    Health["GET /api/health"]
  end

  Gemini[("Gemini 3.5 Flash-Lite")]
  DB[("Supabase Postgres<br/>intake_requests · reports · leads")]
  Resend[("Resend")]
  Cron["GitHub Actions<br/>daily keep-alive"]

  Box -- description --> Intake
  Intake -- "reserve_intake_request()" --> DB
  Intake -- prompt + JSON schema --> Gemini
  Intake -- validated workload lines --> Form
  Form --> Engine --> Results
  Results -- lines --> Reports --> DB
  Results -- email --> Leads --> DB
  Leads --> Resend
  Share -- "public columns only" --> DB
  Share --> Engine2["Same cost engine,<br/>run on the server"]
  Cron --> Health --> DB
```

## Data flow: from a sentence to a shared report

1. **The visitor types a description** (up to 2,000 characters), e.g. *"support bot on GPT-4-class models, 40k chats a month, long system prompt"*. The browser posts it as JSON to `/api/intake`.
2. **The route checks the request before spending anything.** Is the AI switched on? Is the body under 10 KB and sent as JSON? It hashes the visitor's IP with a secret salt; the raw IP is never stored.
3. **One database call reserves the spend.** `reserve_intake_request()` (in `supabase/schema.sql`) checks the per-IP hourly limit and today's spend against the daily cap, then records this call's worst-case cost, all under one lock. If either limit is hit, the visitor gets a clear message and the manual form.
4. **One Gemini call** with the system prompt, the description, a JSON schema for the reply (the model copies request counts and their period, e.g. 2,000 + "day", and our code converts to per month), "low" thinking, a 4,096-token output limit and a 15-second timeout. The prompt is in `PROMPTS.md`.
5. **The real cost is recorded**, from the token counts Gemini returns and our own price table, replacing the worst-case estimate.
6. **The reply is validated in code** (`src/lib/intake/parse.ts`) against the same Zod schema the form uses. Unknown model ids are dropped, numbers are bounded and percentages are converted to shares. Anything invalid, a timeout or a provider error falls back to the form with a message.
7. **The visitor reviews the lines in the form.** Every value the model inferred carries an "AI guess" badge. Nothing is calculated until they press *Calculate savings*.
8. **The cost engine runs in the browser.** It's deterministic and instant, with no network call: downgrade, then routing, then caching, then batch, each measured on what the previous step left. Meterline's 20% commitment is shown separately on top (`COST_ENGINE.md`).
9. **Saving and sharing.** *Create a share link* posts the lines to `/api/reports`. The server validates them again with the same schema and stores them under a random 12-character slug (72 bits, so links can't be guessed). *Email me this report* stores the lead in a separate `leads` table, then sends the link through Resend.
10. **The public page `/r/[slug]`** reads only the report's public columns (id, slug, lines, date) and re-runs the same engine on the server. The result is cached, so link previews and repeat visits don't hit the database. The OG and X card images are drawn from the same numbers.

We store **inputs, not results**. A shared report is recomputed with the current price table, so when a provider changes prices the page shows the new figures and says so ("Figures use today's prices").

## Why this stack

| Choice | Why | What we gave up |
|---|---|---|
| **Next.js 16 (App Router) on Vercel** | One TypeScript codebase for a static landing page, server routes that keep keys secret, per-report meta tags for link previews, and `next/og` for the savings images. Partial prerendering serves the share page's shell from the CDN while the report streams in. | A plain React SPA (e.g. Vite) would be simpler, but crawlers need server-rendered meta tags per report for previews, which an SPA can't give without a second server. |
| **TypeScript + Zod** | One schema (`src/lib/workload.ts`) checks the form, the LLM's output and every API body, so all three agree on what a valid workload is. | A little ceremony around types. |
| **Supabase (Postgres)** | Real SQL. The spend cap needed a check and an insert in one locked step, which a SQL function gives us. Reports and leads are relational (a lead belongs to a report). Row level security, and a free tier. | Free projects pause after a week of low activity, hence the daily keep-alive job. |
| **Gemini 3.5 Flash-Lite** | Cheap ($0.30 in / $2.50 out per 1M tokens), native JSON-schema output, and it answered every test case in 1.5–9 seconds. We started on Gemini 3.8 Flash, but on 24 Dec it gave no reply within 60 seconds on five tries (PROMPTS.md). The model id is an environment variable. | Weaker at arithmetic, so the model copies counts and periods, and code converts them. Locked to one provider's API shape (about 100 lines in `gemini.ts` to swap). |
| **Resend** | One REST call with an idempotency key; no SDK needed. | Free plan: 100 emails a day. |
| **Tailwind, Vitest, GitHub Actions** | Fast to write and run. CI runs lint, typecheck and 100+ tests on every push. | |

## Keeping LLM cost and latency bounded

The only LLM call in the product is the intake helper, and every limit on it is enforced on the server:

| Control | Value | Where |
|---|---|---|
| AI never touches the maths | The cost engine has no LLM calls | `src/lib/engine/` |
| Input length | 2,000 characters (10 KB body) | `INTAKE_MAX_CHARS`, `readJsonBody` |
| Output length | 4,096 tokens, "low" thinking | `gemini.ts` |
| Timeout | 15 seconds, then the manual form | `gemini.ts` |
| Per-visitor limit | 10 calls per IP per hour | `RATE_LIMIT_INTAKE_PER_HOUR` |
| Daily spend cap | **$2/day** (brief allows $5) | `LLM_DAILY_CAP_USD`, checked in SQL |
| Database unreachable | Fail closed: no limits checked means no AI call | `handle.ts` |
| Unknown model in config | Priced at flagship rates ($4 / $20) so the cap errs safe | `callCostUsd` |
| Kill switch | `INTAKE_ENABLED=false`, no deploy needed | `env.ts` |

**The cap maths.** The worst case for one call is about $0.011: about 1,900 input tokens (the prompt plus a full 2,000-character description) and the full 4,096 output tokens. At $2/day that's at least 185 calls before the cap. A measured live call (about 1,230 in, 170 out) costs about $0.0008, and the reservation is lowered to the real cost afterwards, so in practice it's nearer 2,500 calls a day. The $3 gap between our $2 cap and the brief's $5 covers what an estimate can't know in advance, such as billing for a call that timed out on our side.

**Latency.** The engine runs in the browser, so results appear instantly once the form is filled. The AI step's worst case is the 15-second timeout; the form never waits on it.

**Production key.** The deployed key must be on Gemini's paid tier. Google's terms only allow paid services for apps used by people in the EEA, Switzerland or the UK, and on the free tier Google may use submitted text to improve its products. The daily cap is what makes a billing-enabled key safe to expose.

## What happens when the cap is hit

`reserve_intake_request()` returns `-2`, and `/api/intake` answers `503 {"ok": false, "reason": "cap_reached"}` without calling Gemini. The visitor sees *"The AI helper has used up today's budget. Fill in the form below instead; the results are the same."* Nothing is queued or retried. Everything else keeps working: the form, the engine, results, share links and emails. The cap resets at 00:00 UTC (05:30 IST). Every other AI failure behaves the same way, with its own message: rate limited (429), timeout or bad output (502), nothing to extract (422), switched off (503).

## Abuse protection

| Endpoint | Protection |
|---|---|
| `/api/intake` | 10/hour per IP, 2,000 characters, 10 KB body, $2/day cap, fail closed |
| `/api/reports` | 30/hour per IP, 20 KB body, at most 10 lines, every field bounded by the schema, unknown models rejected |
| `/api/leads` | 5/hour per IP, 5 KB body, valid email only, **at most 3 emails per address per day** (so the form can't flood a stranger's inbox, however many IPs are used), hidden honeypot field, asked only after results, no user-typed text ever placed in an email |
| All APIs | Body must be sent as `application/json`. A page on another site can't do that without a CORS preflight, which we never approve, so it can't make its visitors' browsers post to us and spread requests across their IPs. |

- **IPs:** stored only as salted SHA-256 hashes. Vercel overwrites `X-Forwarded-For`, so visitors can't fake their IP to dodge limits. On another host, this would need checking.
- **Data:** table permissions are granted only to `service_role`, and row level security is on with no policies, so the public Supabase keys can't read or write anything. The service-role key is only imported in server code (`import "server-only"`). The share page selects only public columns, and personal data lives in a separate table. Share pages are `noindex`.
- **Headers:** `frame-ancestors 'none'` (no clickjacking), `nosniff`, a strict referrer policy, HSTS, a permissions policy and no `X-Powered-By`.

**How it was tested (Day 5).** A script ran 28 attack checks against the production build: wrong content types, cross-site preflight, oversized and malformed bodies, Infinity and unknown models, path-traversal slugs, email header injection, stored HTML in labels, personal data on the public page, error leakage and the report rate limit. All 28 were handled. The build was scanned for marker values standing in for every secret: none appeared in any build output. The test also found a real bug. The first version of the cap read today's spend and then inserted in two separate steps. Against a real Postgres, 400 simultaneous requests all read "under the cap" and **all 400 went through ($6.96 against a $2 cap)**. The locked SQL function lets through exactly 114 ($1.98), Under 150 parallel requests, the app's full code path (handler, Supabase client, SQL function) made exactly the 123 model calls the cap allowed for those requests and refused the rest.

**Known gaps.** The report and lead hourly limits are still check-then-insert, so a burst can slightly exceed them; that costs nothing, so it isn't worth a lock. Someone with many IPs can still use up the AI budget for the day, but never more than the cap, and the form keeps working. Workload labels are user text shown on a public page: escaped, 60 characters at most, and not indexed.

## What we'd change for 10,000 reports a day

10,000 reports a day is about 0.1 a second on average, with launch-day peaks perhaps 50 times that. Vercel and Supabase's HTTP API handle that load; the limits that break first are quotas and the spend cap.

1. **AI budget.** If 40% of visitors use the box, that's 4,000 calls a day at about $0.0008, so roughly $3.20/day. A $2 cap would switch the helper off by mid-afternoon. The cap is a business number (under a tenth of a cent per assisted report), so raise it deliberately, alert at 80%, and use Gemini's implicit caching of the identical system prompt to cut input cost.
2. **The cap's lock.** `reserve_intake_request()` sums today's rows under one global lock. That's fine at a few thousand calls a day, but at more it becomes a queue. Replace it with one counter row per day: `update daily_spend set spent = spent + $1 where day = today and spent + $1 <= cap`, which is a single-row atomic update.
3. **Rate limits.** Move per-IP limits out of Postgres and into Vercel's firewall rate-limit rules or Redis (e.g. Upstash), so every request isn't a count query. Keep the money cap in Postgres, where it's exact.
4. **Email.** Resend's free plan stops at 100 a day. At around 15% of reports leaving an email, that's 1,500 a day, so the Pro plan (50,000 a month) is needed. Move sending to a queue with retries, so a Resend outage doesn't slow the request.
5. **Share pages and OG images.** Reports are already cached per slug. A report's inputs never change, so add long-lived `Cache-Control` to the OG images and let the CDN absorb crawler traffic from X, LinkedIn and Slack unfurls.
6. **Database size and plan.** A report row is about 1 KB, so 10,000 a day is about 10 MB a day, and the free plan's 500 MB lasts around 7 weeks. Move to Supabase Pro (no pausing, backups), and delete `intake_requests` rows after 30 days.
7. **Prices as data.** Move the price table from code into a versioned table, with a scheduled job that checks each provider's pricing page and opens a pull request on changes. This also enables the bonus feature: re-running saved reports and emailing people whose savings changed.
8. **Observability.** Log events (report created, AI fallback by reason, cap reached, email failed) to a metrics store, and alert on fallback rate and cap use, not just errors.
