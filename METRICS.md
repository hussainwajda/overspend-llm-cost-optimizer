# Metrics

People use Overspend a few times a year: when the bill jumps, before a board meeting, when a provider changes prices. Daily or weekly active users would punish the tool for doing its job quickly. What matters is whether each visit finds real money for a team Meterline could help.

## North Star: qualified reports per week

**A qualified report is a completed report that shows at least $1,000/month in savings, from a visitor who left an email.**

- It only grows when the tool does something useful (finds real savings) for the people Meterline sells to (teams with big bills).
- It counts reachable people, not anonymous page views.
- It can't be gamed by inflating savings without breaking trust. That would show up later as calls that don't convert, which we track next to it.

## Three input metrics that drive it

1. **Completion rate:** visitors who reach a result ÷ new visitors. This covers form friction and AI intake quality (how often the plain-English box fills the form without falling back). Target: 18%.
2. **Share loop:** new reports started from a shared link ÷ all reports. This is the growth loop the brief asks for; it's driven by how often people create a link and how well the preview card earns clicks. Target: 0.25.
3. **Email capture on high-savings reports:** emails left ÷ reports showing over $1,000/month. This measures whether the offer at the moment of the result is worth an email. Target: 25%.

Qualified reports ≈ visitors × completion × (1 + share loop) × share of high-savings reports × email capture.

## What I'd instrument first

Seven events, with no personal data (the slug and a savings band, never the email):

| Event | Properties |
|---|---|
| `visit` | referrer, `from_share` slug if the visitor came from a shared link |
| `intake_result` | outcome: filled / rate_limited / cap_reached / failed / no_workloads |
| `report_completed` | savings band, number of lines, whether the AI was used |
| `share_link_created` | savings band |
| `shared_report_viewed` | slug, referrer (X, LinkedIn, Slack, direct) |
| `lead_submitted` | kind (report or price alert), savings band, call requested |
| `call_booked` | from Meterline's CRM, joined back by lead |

`report_completed` and `shared_report_viewed` come first: together they give completion rate and the share loop, the two numbers that decide whether distribution is working at all.

## What would make me change direction

- **After 1,000 completed reports, fewer than 10% show over $1,000/month in savings.** We're attracting hobbyists, not Meterline's buyers. Stop broad community posting and move effort to gateway trials and direct outreach to CTOs of funded startups.
- **The share loop stays under 0.05 after two redesigns of the preview card.** People don't share savings publicly. Drop the loop as a growth bet and put that effort into price-change content.
- **Call → paying below 6%** (the break-even in UNIT_ECONOMICS.md). The tool works but Meterline's offer doesn't. Change the offer, not the calculator.
