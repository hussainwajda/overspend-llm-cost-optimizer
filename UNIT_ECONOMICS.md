# Unit Economics

Rough numbers, every assumption stated, to be replaced by real data as it arrives.

## What a converted customer is worth

| Assumption | Value | Why |
|---|---|---|
| Customer's LLM spend today (list) | $15,000/month | Teams saving over $1,000/month typically spend $2k–$50k |
| Spend left after optimising | $7,500/month | Overspend's own levers (downgrade, caching, batch) typically cut 40–60% |
| Meterline's price | 80% of list | The brief's flat 20% commitment discount |
| Meterline's cost | 70% of list | Assumed committed-use rate from providers |
| Gross margin | 10 points of list = **12.5% of revenue** | (80 − 70) ÷ 80 |
| Average lifetime | 24 months | Annual commitments, about half renew |

**One customer = $6,000/month revenue ($72k a year), $750/month gross profit, so about $9,000 a year and $18,000 over its lifetime.**

The twist: Overspend tells customers to spend *less*. Meterline earns on what remains, and its router makes the switch painless.

## Customer acquisition cost by channel

Effort is valued at $60/hour for the founder or engineer doing distribution, and $100/hour for sales. Base-case funnel:

- **Report → call booked: 2%.** 15% of reports show over $1,000/month in savings, and about 13% of those ask for a call.
- **Call → paying customer: 20%.**
- So **1 customer per 250 reports**, and 5 calls per customer at 3 hours each (call plus follow-up) = **$1,500 of sales time** per customer.
- Hosting, AI and email: about $0.01 per report, negligible.

| Channel (from GTM.md) | Effort → reports | Cost per report | Intent vs average | Marketing per customer | **CAC** |
|---|---|---|---|---|---|
| Show HN / community posts | 6 h → 150 | $2.40 | 1× | $600 | **$2,100** |
| Price-change posts | 2 h → 40 | $3.00 | 1× | $750 | **$2,250** |
| Help-first replies | 15 min → 0.5 | $30 | 3× (they just complained about their bill) | $2,500 | **$4,000** |
| Intros from interviewees | 1 h → 1 | $60 | 5× | $3,000 | **$4,500** |
| Meterline gateway trials | already in the funnel | ~$0 | 10× | ~$0 | **~$1,500** (sales time only) |

Marketing per customer = cost per report × 250 ÷ intent. CAC = marketing + $1,500 sales.

**Payback:** a $2,100–$4,500 CAC is 3 to 6 months of a customer's $750 gross profit. **LTV:CAC** is $18,000 ÷ $4,500 = 4× at worst.

## Conversion rates needed to be profitable

Profitable here means LTV:CAC of at least 3:1, so CAC at most $6,000. After $1,500 of sales time, that leaves $4,500 of marketing per customer.

| Channel | Most reports we can afford per customer | **Report → paying needed** | With 20% call → paying, **report → call needed** |
|---|---|---|---|
| Community posts ($2.40) | 1,875 | 0.05% | 0.27% (base case is 2%) |
| Help-first replies ($30) | 150 | 0.67% | 3.3% (base case, at 3× intent, is 6%) |

Community channels have about 7× headroom on report → call, replies about 2×. The real constraint is **call → paying**: below about 6%, sales time alone ($100 × 3 h × 17 calls = $5,000 per customer) eats almost the whole budget. So the number to watch first is the close rate, not traffic.

## What would have to be true for $1M ARR in 18 months

Counting what customers pay, $1M ARR is only **14 customers** at $72k. But about 87% of that passes straight to the model providers, so the honest target is **$1M of gross profit a year, which is 111 customers**.

| Step | Math | Result |
|---|---|---|
| Customers | $1M ÷ $9,000 | 111 |
| Calls | 111 ÷ 20% | 555, about 37 a month over 15 selling months (one salesperson can take about 60) |
| Reports | 555 ÷ 2% | 27,750, about 1,850 a month on average |
| Visitors | 27,750 ÷ 18% completion | about 154,000, roughly 10,000 a month |

For that to happen:

1. **The right people show up.** At least 15% of reports come from teams spending over $2k/month, not hobbyists.
2. **Meterline beats DIY.** The report already shows how to save; at least 20% of calls must still find routing plus committed capacity worth paying for.
3. **Remaining spend holds at about $7.5k/month** and grows with usage.
4. **Traffic compounds.** 10,000 visitors a month needs price-change content, the share loop (0.25 new reports per report) and gateway trials to keep working long after launch week.
5. **Customers stay after the easy savings are taken.** If they optimise once and leave, lifetime falls below 12 months and LTV:CAC drops to about 2×.
