"use client";

import dynamic from "next/dynamic";

// The estimator reads saved form data from localStorage, which only exists in
// the browser. Loading it with ssr: false means it never renders on the
// server, so the first render already has the saved values and there's no
// flash of default values (or hydration mismatch).
const Estimator = dynamic(() => import("./Estimator"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="h-[420px] animate-pulse rounded-lg border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900"
    />
  ),
});

export function EstimatorLoader() {
  return <Estimator />;
}
