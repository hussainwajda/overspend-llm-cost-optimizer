# Go-to-Market

## Target user

**The CTO or founding engineer at a seed-to-Series-A software startup (5 to 40 people) that shipped an LLM feature in the last year and now spends $2k to $50k a month on LLM APIs.**

They chose a model at launch, it worked, and nobody has looked at it since. They own the bill but have no time for a pricing project, and they don't trust vendor calculators.

## The moment they need it

The month the LLM invoice jumps after a launch and becomes bigger than the AWS bill, and the CEO forwards it with "can we get this down?". Or board prep, where gross margin suddenly includes "AI costs". They have one afternoon to find an answer.

What they search: *"reduce OpenAI API costs"*, *"cheaper alternative to [model]"*, *"prompt caching pricing"*, *"batch API discount"*, *"LLM pricing comparison"*.

Existing tools price one model at a time (llm-prices.com, Artificial Analysis's calculator). None says *which* cheaper model is good enough for *this* task and how the levers combine. That gap is our wedge.

## Where they spend time

- **Hacker News**: front page and Show HN, read daily.
- **Latent Space**: the newsletter and podcast, and its Discord (about 11.5k members) where applied AI engineers compare stacks.
- **MLOps Community Slack** (about 31k members): the LLM-in-production channels.
- **Reddit**: r/LLMDevs (app builders) and r/LocalLLaMA (the open-weight crowd who care about Groq-hosted Llama prices).
- **X**: the AI-engineering circle that reacts to every price change: swyx, Simon Willison (who maintains llm-prices.com) and the Artificial Analysis account.
- **Provider communities**: the OpenAI developer forum and Anthropic's Discord, where cost questions come up weekly.

## First 100 users in 30 days, no budget

A "user" is someone who completes a report.

| Week | Action | Target |
|---|---|---|
| 1 | The three customer-conversation interviewees run it on their real stack. Ask each for two intros to engineers with bigger bills. | 10 |
| 1 | X thread: "I priced 8 common LLM workloads at this week's list prices", one share link per workload. Every link is a live demo with its own savings card. | 15 |
| 2 | **Show HN**, Tuesday morning US time, linking the methodology (COST_ENGINE.md) and inviting people to check the maths. Answer every comment within the hour. | 40 |
| 2–4 | **Help-first replies.** Every day, search HN, Reddit and X for people complaining about their LLM bill. Run *their* described workload through Overspend and reply with that specific share link, never a bare homepage link. Two a day. | 15 |
| 3–4 | **Price-change posts.** Within 24 hours of any provider price change, post "what this does to a typical support bot, RAG app and tagging job" with share links, in Latent Space Discord and r/LLMDevs. | 20 |

Built into the product: every result has a share link with a savings image, offered at the moment people see the number. If each report brings in 0.25 new reports through shares, the 100 become about 125 without extra work.

## One channel only Meterline can use

**Meterline's gateway traffic.** Teams trialling Meterline's router already send real requests through it. Meterline can generate an Overspend report from their *actual* logs, with no estimated token counts, and attach it to every sales follow-up. In aggregate and anonymised, the same data supports a monthly "LLM Spend Index" (share of traffic on frontier models, typical cache-hit rates) that no one else can publish. Each issue ends with "check your own stack".

## What good week-1 numbers look like

Assuming a Show HN that reaches the front page for a few hours:

| Metric | Good week 1 |
|---|---|
| Unique visitors | 1,500 |
| Visitors who complete a report | 18% (≈270) |
| Reports that used the AI box without falling back to the form | 85%+ |
| Reports that create a share link | 8% (≈22), bringing about 60 visitors back |
| Reports that leave an email | 12% (≈32) |
| Reports with savings over $1,000/month | 15% (≈40) |
| Calls requested | 4 or more |

If completion is under 10%, the form is the problem, not distribution. If share links are under 3%, the savings card isn't worth showing off.
