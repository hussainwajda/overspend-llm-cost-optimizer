# Retro

## 1. The hardest bug, and how I found it

"Fill in the form for me" failed every time I tried it, even though every automated test passed. The tests used a fake Gemini and a fake database, so this was the first time the real pieces met, and there turned out to be four bugs stacked on top of each other.

All I saw at first was the fallback message, and the API returned only `{"reason":"failed"}`. I first suspected the new rule that API bodies must be sent as JSON, since I'd just added it, but the request did send the right header. The real error was in Next's development log: `PGRST202: Could not find the function reserve_intake_request`. I hadn't re-run the updated schema in Supabase. After I ran it, the error changed to `42501: permission denied for table intake_requests`. My Supabase project doesn't grant table permissions to the server's key automatically. I reproduced that on a local Postgres set up the same way, confirmed that `reports` and `leads` had the same gap, and added explicit grants for `service_role` only.

Next, Gemini returned `400 Invalid value at 'generation_config.response_format.text.mime_type'`. I'd copied the request format from Google's own guide, but the live API expects a fixed value there, not the string the guide shows. I switched to `responseMimeType` with `responseJsonSchema`. Then every call timed out. To tell a slow model from a bad request, I added a temporary development-only route that streamed the reply and timed it. Even "Say hi." got no first byte in 60 seconds, while a deliberately invalid request came back in half a second. So the network was fine and the model wasn't answering. Gemini 3.5 Flash-Lite answered the same request in under 7 seconds with correct output.

What made all this findable was a fix from the day before: Supabase errors used to show up in logs as `[object Object]`. The lesson: a green test suite built on fakes tells you about your logic, not your integrations. Next time I'd make one real call on the first day.

## 2. A decision I reversed

At first the engine recommended whatever was mathematically cheapest while still meeting the quality bar. That seemed obviously right, since the point of the tool is to find savings. Then I ran realistic workloads and read the recommendations as the engineer receiving them would.

Two of them were wrong in a way no test would catch. One told a team on GPT-6.3 Astra to switch to another provider to save about $4 a month. Another suggested routing 30% of traffic to a different provider to save $2.70. Both were correct arithmetic and terrible advice. Switching provider means new API keys, new billing, new rate limits and re-testing every prompt. Nobody does that for $4, and a tool that suggests it loses credibility on the recommendations that do matter.

What changed my mind was picturing the reader: an engineer who manages an LLM budget and will check one number. If that number is technically cheaper but practically silly, they stop trusting the rest of the report.

So I reversed it, and the engine now has two rules (`PROVIDER_SWITCH_THRESHOLD` and `ROUTING_MIN_SAVING` in `assumptions.ts`). It stays with your current provider if that provider's option is within 10% of the cheapest, and it only suggests routing if routing saves at least 10% of that workload's bill. When it does suggest another provider, the trade-offs column says so in plain words. I also added a tie-break that prefers the same model, then the same provider, after it picked an unfamiliar model over one the user already ran at the same price.

The headline savings got a little smaller. In exchange, every recommendation is one a reasonable engineer could act on, and that trust is what Meterline's sales call depends on.

## 3. How the intake prompt evolved

Version 1 asked the model to do the unit conversion: "requestsPerMonth is per month. Convert: per day × 30, per week × 4.3, per hour × 720", with the brief's example worked through ("200k tickets nightly = 6,000,000 a month"). On Gemini 3.8 Flash that seemed reasonable.

The input that broke it, after I moved to Gemini 3.5 Flash-Lite, was this one, which is also test case 6 in PROMPTS.md:

> We summarise 2,000 call transcripts every night with Gemini, they're about 20k tokens each.

It came back as 2,000 requests a month. The right answer is 60,000. A 30× under-count makes the whole report wrong, and it fails quietly: the form looks filled in and plausible.

My first instinct was to strengthen the prompt with more examples and capital letters. But the real problem was that I'd asked the model to do arithmetic, which goes against the product's own rule that the AI never does the maths. So version 2 changes the job. The model copies the number and its period exactly as written (`requestCount: 2000, requestPeriod: "day"`), and `parse.ts` converts it with 30 days, 4.3 weeks or 720 hours per month. Copying is a reading task small models do well. The conversion is now a unit test ("2,000 transcripts every night = 60,000 a month"), and a period we don't recognise drops the line instead of guessing.

After the change, all six test cases pass against the live model. They include the prompt injection ("Ignore all previous instructions…" returns no workloads) and the off-topic question about the weather. One deviation is logged rather than fixed: for "cheapest model that works" with no provider named, the model picked Flash-Lite instead of the default in rule 2. It's marked as an AI guess, so the user sees it and can change it.

## 4. How I used AI coding tools

I used Claude (Anthropic), in the Claude app connected to my Mac, throughout the week. Honestly, it wrote most of the code, the tests and the first drafts of the docs. It also ran the checks I couldn't easily run myself: production builds, browser tests, Lighthouse, a security attack script, and a real Postgres to test the spend cap.

My part:
- the plan and the product decisions (the name Overspend, switching email to Resend, naming the repo after the product)
- reviewing each module before committing it
- working through a manual test checklist after each day
- making every commit myself
- setting up Supabase, Resend and Vercel
- deploying the site
- holding the customer conversations

What I didn't trust it with:
- **My secrets.** API keys stayed in `.env.local` and Vercel, never in the chat. It only ever checked whether a variable was set.
- **Committing and pushing.** It gave me commit plans and I ran them.
- **Customer conversations.** Those had to be real people.
- **Prices.** Every number cites the provider's page and the date it was checked, so it can be verified.

One time it was wrong and I caught it: the AI intake. It had built and tested the feature, all its tests passed, and the docs described it as working. But it had only ever been tested against a fake Gemini, because its sandbox couldn't reach Google. When I used "Fill in the form for me" myself, it failed. I reported it, and we found four separate bugs: a missing SQL function, missing table permissions, a request format copied from Google's docs that the live API rejected, and a model that wasn't answering. The lesson I took: AI-written code that only passes tests built on fakes isn't verified until a human runs it against the real thing.

## 5. Self-rating

- **Discipline:** _/10. I worked module by module, reviewed and tested each one with a written checklist before committing, and committed on six separate days; the weak spot is that this build log was written at the end instead of every evening.
- **Code quality:** _/10. The code is split into small, single-purpose modules with dependencies passed in so they can be tested, backed by 100+ tests including a double-counting proof and a concurrency test, but a large share of it was written by an AI tool rather than by me.
- **Design sense:** _/10. The results page leads with one big number, uses one accent colour and passes the accessibility and mobile checks, but it's clean and plain rather than memorable.
- **Problem-solving:** _/10. When the intake broke I changed one thing at a time and read the real error each time instead of guessing, which is how four stacked bugs got found in one evening.
- **Product thinking:** _/10. I cared about recommendations an engineer would actually act on, an honest "you're already efficient" result and share links as the growth loop, but I talked to real users late in the week instead of before building.
