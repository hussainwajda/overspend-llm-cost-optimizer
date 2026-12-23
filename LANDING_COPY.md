# Landing Copy

Copy for the Overspend home page and launch posts. The hero, CTA and FAQ below are live on the site. The social proof block is mocked and only lives in this file.

## Hero

**Headline** (9 words)

> Find out how much you're overpaying for LLM APIs

**Subheadline** (23 words)

> Describe your LLM workload. See cheaper models that meet your quality bar, the discounts you're missing, and your yearly savings. Free, no sign-up.

Why this wording: the people we're writing for already suspect they overpay. The headline promises a number, not a "platform". The subheadline names the three things they'll get, in the order the results page shows them, and removes the two reasons to bounce (cost, sign-up).

## Primary CTA

> **Check my LLM bill**

Microcopy under the button: *Takes about a minute. Your email is only asked for after you see the results.*

On the results page the CTAs follow the savings:

| Savings | CTA |
|---|---|
| Over $1,000/month | **Email me this report** + "Yes, I'd like a free call with Meterline about capturing these savings." |
| $50 to $1,000/month | **Email me this report** |
| Under $50/month, or already efficient | **Tell me when prices drop for my stack** |
| Shared report (visitor arriving from a link) | **Check your own stack** |

## Social proof block (MOCKED)

> ⚠️ **Mocked for this assignment. These are not real people or real numbers.** This block is not on the live site. Before launch it will be replaced with real quotes, used with permission, from the conversations in CUSTOMER_CONVERSATIONS.md.

> **2,140 reports run · $3.8M a year in savings found** *(mocked)*
>
> "We were tagging every support ticket with our flagship model out of habit. Overspend showed the same job on a small model for a few percent of the cost." *(mocked: Head of Engineering, Series A support tool)*
>
> "The useful part was the order of the levers. It didn't count caching savings on a model it had just told us to drop." *(mocked: Staff Engineer, seed-stage legal AI startup)*
>
> "It told us we were already efficient. That's why I trusted it the second time." *(mocked: CTO, 8-person agency)*

## FAQ

**Is my data stored?**
Not unless you save or share a report. The calculator runs in your browser, and your form is kept in your browser so it survives a reload. If you use the plain-English box, that text is sent once to Google's Gemini API to fill in the form; we don't keep it, only a hashed IP and the cost of the call, for rate limits. If you create a share link or email yourself the report, we store your workload lines (models, volumes, task types and any names you gave them) under a random link. Your email, company, role and spend band are stored separately and never appear on the public page.

**How accurate is this?**
The maths is exact for the numbers you enter: each provider's list prices, applied per token, with every price traced to the official pricing page and the date it was checked. The result is only as good as your token counts, and we lean cautious: a 90% cache hit rate, 30% of requests routed, and no caching for prefixes under 1,024 tokens. Quality tiers come from public benchmarks, not from testing your prompts, so treat a recommended switch as "worth testing" and run your own evals first. Negotiated discounts, taxes and free tiers aren't included.

**Why would a company that sells LLM capacity tell me to spend less?**
Meterline makes money on committed capacity and routing for teams that still spend a lot after optimising. A tool that inflated savings would be caught by the first engineer who checked the maths, so every number here is list-price maths you can check, and the tool tells you when you're already efficient.

**Do I have to switch provider?**
No. If a model from your current provider is within 10% of the cheapest option, we recommend that one, because switching means new API keys, new billing and re-testing your prompts. When we do suggest another provider, the trade-offs column says so.

**Which models are covered?**
19 current models from OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq: each provider's flagship, mid-tier and smallest. Prices were checked on 19 December 2026.
