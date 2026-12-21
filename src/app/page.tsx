import { EstimatorLoader } from "@/components/estimator/EstimatorLoader";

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
          Describe your workload and see which cheaper models would do the same job, which pricing
          levers you&apos;re missing, and what it adds up to over a year. Free, no sign-up.
        </p>
      </header>

      <EstimatorLoader />

      <footer className="border-t border-neutral-200 pt-6 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
        Prices from official provider pages. Built by Meterline.
      </footer>
    </main>
  );
}
