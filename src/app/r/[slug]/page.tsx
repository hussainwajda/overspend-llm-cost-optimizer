import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResultsView } from "@/components/results/ResultsView";
import { ShareButtons } from "@/components/results/ShareButtons";
import { buildReport } from "@/lib/engine/optimize";
import { loadSharedReport, type SharedReport } from "@/lib/reports/load";
import { shareHeadline, sharePostText, shareSummary } from "@/lib/reports/shareText";
import { reportUrl } from "@/lib/site";

// The public page for a saved report: /r/<slug>.
// It shows models, volumes and savings. Email and company live in a different
// table (leads) and are never read here.

type Props = { params: Promise<{ slug: string }> };

async function findReport(slug: string): Promise<SharedReport | null> {
  try {
    return await loadSharedReport(slug);
  } catch (error) {
    console.error(`share page: could not load report: ${String(error)}`);
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const saved = await findReport(slug);
  if (!saved) return { title: "Report not found · Overspend", robots: { index: false } };

  const report = buildReport(saved.lines);
  const title = `${shareHeadline(report)} · Overspend`;
  const description = shareSummary(report);
  return {
    title,
    description,
    // Shared reports are for the people they're sent to, not for search engines.
    robots: { index: false, follow: true },
    alternates: { canonical: `/r/${slug}` },
    openGraph: { title, description, type: "website", url: `/r/${slug}`, siteName: "Overspend" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function SharedReportPage({ params }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
          Overspend
        </Link>
        <Link
          href="/"
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
        >
          Check your own stack
        </Link>
      </header>

      <h1 className="sr-only">Shared LLM cost report</h1>

      {/* The report depends on the URL, so it streams in behind this fallback. */}
      <Suspense fallback={<p className="text-neutral-600 dark:text-neutral-400">Loading report…</p>}>
        <SharedReportBody params={params} />
      </Suspense>

      <footer className="border-t border-neutral-200 pt-6 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
        Prices from official provider pages. Built by Meterline.
      </footer>
    </main>
  );
}

async function SharedReportBody({ params }: Props) {
  const { slug } = await params;
  const saved = await findReport(slug);

  if (!saved) {
    return (
      <section className="flex flex-col gap-4">
        <p className="text-2xl font-semibold">We couldn&apos;t find that report.</p>
        <p className="text-neutral-700 dark:text-neutral-300">
          The link may be mistyped. You can run your own numbers in about a minute.
        </p>
        <div>
          <Link href="/" className="font-medium text-emerald-700 underline dark:text-emerald-400">
            Find out what you&apos;re overpaying
          </Link>
        </div>
      </section>
    );
  }

  const report = buildReport(saved.lines);
  const savedOn = new Date(saved.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  return (
    <>
      <ResultsView
        report={report}
        audience="shared"
        actions={
          <section
            aria-labelledby="shared-cta-heading"
            className="flex flex-col gap-4 rounded-lg border border-neutral-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-neutral-800"
          >
            <div className="flex flex-col gap-1">
              <h3 id="shared-cta-heading" className="text-base font-semibold">
                Is your team overpaying too?
              </h3>
              <p className="text-sm text-neutral-700 dark:text-neutral-300">
                Describe your workload and get your own report in about a minute. Free, no sign-up.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:items-end">
              <Link
                href="/"
                className="rounded-md bg-emerald-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
              >
                Check your own stack
              </Link>
              <ShareButtons url={reportUrl(slug)} postText={sharePostText(report)} />
            </div>
          </section>
        }
      />
      <p className="text-xs text-neutral-600 dark:text-neutral-400">
        Report saved on {savedOn}. Figures use today&apos;s prices, so they can change if providers change theirs.
      </p>
    </>
  );
}
