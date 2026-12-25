# Build Log

The work started from the brief's release on 19 Dec to the deadline at 11:59 PM IST on 25 Dec, so there's one entry per calendar day. Several days' work was committed just after midnight, so git shows it on the next date; each entry says which commits belong to it.

## Day 1 — 2026-12-19
**Hours worked:** 3 hours
**Shipped today:** Read the brief and planned the build module by module (first as 4 days, then 5 days of building plus a final day to submit). Chose the stack: Next.js on Vercel, Supabase and Gemini for the plain-English intake. Picked Nodemailer for email, then switched to Resend the same day: it has a free tier, needs no SMTP password and sends with one REST call. Collected official list prices for 19 models across OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq, each with its source URL and the date checked (PRICING_SOURCES.md).
**Learned:** Providers price the same levers very differently. Caching can be automatic or need explicit cache writes that cost extra, has a minimum prefix length and batch discounts sometimes stack with cache discounts and sometimes don't. A cost engine that treats "caching" as one number would be wrong for half the providers.
**Stuck on:** How to decide objectively whether a cheaper model is "good enough". Settled on the Artificial Analysis Intelligence Index for a base tier, shifted by task type, with every judgment call written down in MODEL_TIERS.md.
**Tomorrow:** Scaffold the app with CI, then the price table, tiers and the first engine functions.

## Day 2 — 2026-12-20
**Hours worked:** 2-3 hours
**Shipped today:** Project setup with TypeScript, Tailwind, Vitest and GitHub Actions CI (lint, typecheck, tests). The typed price table, benchmark-based quality tiers, monthly list cost, the cheapest qualifying downgrade and the cost function with caching, batch and long-prompt pricing. Commits `4c821ff` to `335ef4e`, made between midnight and 1 AM.
**Learned:** The build couldn't download Google Fonts in a locked-down environment, so the fonts came from the `geist` npm package instead. Vitest warned about loading an ESM config as CommonJS, fixed by renaming it to `vitest.config.mts`.
**Stuck on:** CI typecheck failed on Next's global `LayoutProps` type in the root layout; replaced it with an explicit `{ children: React.ReactNode }`.
**Tomorrow:** Apply the levers in order, prove they're not double-counted and build the workload form.

## Day 3 — 2026-12-21
**Hours worked:** 7 hours
**Shipped today:** Ranking downgrade options by their cost after caching and batch. Applying the four levers in a fixed order (downgrade, routing, caching, batch), with a test proving the savings are never double-counted. The multi-line workload form with friendly field errors and localStorage persistence. Renamed the app to Overspend. Commits `cfb24a8` to `a615631`.
**Learned:** Each lever has to be measured on what the previous one left. Otherwise you claim caching savings on a model you've just told the user to drop and the total can exceed the bill.
**Stuck on:** Recommendations an engineer would reject: switching provider to save $4 a month, or routing to another provider to save $2.70. These are mathematically cheaper but nobody would do them.
**Tomorrow:** Fix those recommendation rules, then the AI intake, abuse limits and the results page.

## Day 4 — 2026-12-22
**Hours worked:** 8 hours
**Shipped today:** Morning: stay with the current provider if it's within 10% of the cheapest and skip routing unless it saves at least 10% of the line. The Gemini intake with structured JSON output and validation of every line, `POST /api/intake` with a form fallback on every failure, the per-IP rate limit and daily LLM spend cap in Supabase, the plain-English box with "AI guess" badges, the results page with the lever chart and top-3 comparison and PROMPTS.md (`4747fc8` to `e362ae5`). Night: request body size limits and IP hashing, report emails through Resend, saving reports and capturing leads (`b41d5a3` to `76fa9e9`).
**Learned:** Next.js 16 Cache Components rules: anything reading request data has to sit inside `<Suspense>` or use `"use cache"`. Also the value of failing closed: if the database that enforces the limits can't be reached, the AI call doesn't happen.
**Stuck on:** Browser tests that read the wrong "alert" (Next's route announcer also has that role) and form ids starting with a digit, which broke CSS selectors until they got a `line-` prefix.
**Tomorrow:** Public share pages with savings preview images and the share and email panel on results.

## Day 5 — 2026-12-23
**Hours worked:** 5 hours
**Shipped today:** `/api/reports` and `/api/leads`, the public `/r/[slug]` share page with no personal data, the Open Graph and X card images showing the savings, the share link and email signup on results and the Day 4 docs (`3cc82a9` to `1a07a24`, just after midnight). In the evening: the security and design pass that was committed the next night.
**Learned:** Store a report's inputs, not its results, so a shared link always uses current prices. Open Graph images from `next/og` only support flexbox layouts.
**Stuck on:** Two of my seven commit commands didn't run, leaving files untracked and one of the commits that did land depended on them. Undid the last two commits with `git reset HEAD~2` and redid all four in order.
**Tomorrow:** Run the AI helper against the real APIs, fix what breaks and write the architecture and business docs.

## Day 6 — 2026-12-24
**Hours worked:** 4 hours
**Shipped today:** Twelve commits (`d5b50cc` to `7886c03`, just after midnight): the AI helper working against the real APIs, refusing API bodies not sent as JSON, at most 3 report emails per address per day, system fonts and inlined CSS, security headers, trade-offs visible on phones, a CTA and FAQ on the home page, a health check and daily keep-alive, removing unused exports, ARCHITECTURE.md, GTM.md, UNIT_ECONOMICS.md, METRICS.md, LANDING_COPY.md and the README rewrite.
**Learned:** The first spend cap read today's total and then inserted a row in two steps. Against a real Postgres, 400 simultaneous requests all got through: $6.96 against a $2 cap. A single locked SQL function fixed it (114 got through, $1.98). Also: newer Supabase projects don't grant table permissions automatically and LLM arithmetic isn't reliable enough to trust with unit conversions.
**Stuck on:** "Fill in the form for me" didn't work, for four separate reasons found one after another in the dev log: a missing SQL function, missing table permissions, a JSON request format Google's API rejected and Gemini 3.8 Flash not answering within 60 seconds. Switched to Gemini 3.5 Flash-Lite and moved the per-month conversion from the prompt into code.
**Tomorrow:** Deploy, check the live site, write the remaining docs and submit.

## Day 7 — 2026-12-25 (deadline day)
**Hours worked:** 3 hours
**Shipped today:** Deployed to Vercel (https://overspend-llm-cost-optimizer.vercel.app). Checked the live site: health check, saved reports and security headers work. Found two config problems on the live site: share links pointing at localhost because `NEXT_PUBLIC_SITE_URL` was i directly copied from local env settings when configuring the vercel deployment and the AI helper failing on Vercel. Wrote BUILD_LOG.md, RETRO.md and CUSTOMER_CONVERSATIONS.md and submitted.
**Learned:** A deployment isn't finished until the live URL has been tested. Every bug I found today was in configuration, not code.
**Stuck on:** The Internshala submission window closed before I finished, so I'm submitting through the Google Form.
**Tomorrow:** Wait to hear about Round 2. Then the bonus features: re-running saved reports when prices change and importing usage CSVs.
