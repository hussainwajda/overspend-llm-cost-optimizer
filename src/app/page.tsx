import { EstimatorLoader } from "@/components/estimator/EstimatorLoader";

// The same answers as LANDING_COPY.md. Plain <details> elements: no
// JavaScript, keyboard accessible, and fully readable by crawlers.
const FAQ = [
  {
    question: "Is my data stored?",
    answer:
      "Not unless you save or share a report. The calculator runs in your browser, and your form is kept in your browser so it survives a reload. If you use the plain-English box, that text is sent once to Google's Gemini API to fill in the form; we don't keep it, only a hashed IP and the cost of the call, for rate limits. If you create a share link or email yourself the report, we store your workload lines (models, volumes, task types and any names you gave them) under a random link. Your email, company, role and spend band are stored separately and never appear on the public page.",
  },
  {
    question: "How accurate is this?",
    answer:
      "The maths is exact for the numbers you enter: each provider's list prices, applied per token, with every price traced to the official pricing page and the date it was checked. The result is only as good as your token counts, and we lean cautious: a 90% cache hit rate, 30% of requests routed, and no caching for prefixes under 1,024 tokens. Quality tiers come from public benchmarks, not from testing your prompts, so treat a recommended switch as \"worth testing\" and run your own evals first. Negotiated discounts, taxes and free tiers aren't included.",
  },
  {
    question: "Why would a company that sells LLM capacity tell me to spend less?",
    answer:
      "Meterline makes money on committed capacity and routing for teams that still spend a lot after optimising. A tool that inflated savings would be caught by the first engineer who checked the maths, so every number here is list-price maths you can check, and the tool tells you when you're already efficient.",
  },
  {
    question: "Do I have to switch provider?",
    answer:
      "No. If a model from your current provider is within 10% of the cheapest option, we recommend that one, because switching means new API keys, new billing and re-testing your prompts. When we do suggest another provider, the trade-offs column says so.",
  },
  {
    question: "Which models are covered?",
    answer:
      "19 current models from OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq: each provider's flagship, mid-tier and smallest. Prices were checked on 19 December 2026.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-12 sm:px-6 sm:py-16">
      <header className="flex max-w-2xl flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
          Overspend
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Find out how much you&apos;re overpaying for LLM APIs
        </h1>
        <p className="text-lg text-neutral-600 dark:text-neutral-400">
          Describe your LLM workload. See cheaper models that meet your quality bar, the discounts
          you&apos;re missing, and your yearly savings. Free, no sign-up.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <a
            href="#estimator"
            className="rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Check my LLM bill
          </a>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Takes about a minute. Your email is only asked for after you see the results.
          </p>
        </div>
      </header>

      <div id="estimator" className="scroll-mt-6">
        <EstimatorLoader />
      </div>

      <section aria-labelledby="faq-heading" className="flex max-w-3xl flex-col gap-3">
        <h2 id="faq-heading" className="text-xl font-semibold">
          Questions
        </h2>
        <div className="divide-y divide-neutral-200 border-y border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
          {FAQ.map((item) => (
            <details key={item.question} className="group py-3">
              <summary className="cursor-pointer font-medium marker:text-neutral-400">{item.question}</summary>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-neutral-200 pt-6 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
        Prices from official provider pages. Built by Meterline.
      </footer>
    </main>
  );
}
