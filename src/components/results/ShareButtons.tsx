"use client";

import { useState } from "react";

type Props = {
  url: string;
  postText: string; // pre-filled text for the post on X
};

// Copy the link, or open a pre-filled post on X or LinkedIn.
// Plain links to each site's own share page: no third-party scripts.
export function ShareButtons({ url, postText }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked: the link is still selectable in the box above.
    }
  }

  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(postText)}&url=${encodeURIComponent(url)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const linkClasses =
    "rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-neutral-700 dark:hover:bg-neutral-900";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={copy} className={linkClasses}>
        {copied ? "Copied" : "Copy link"}
      </button>
      <a href={xUrl} target="_blank" rel="noopener noreferrer" className={linkClasses}>
        Post on X<span className="sr-only"> (opens in a new tab)</span>
      </a>
      <a href={linkedInUrl} target="_blank" rel="noopener noreferrer" className={linkClasses}>
        Share on LinkedIn<span className="sr-only"> (opens in a new tab)</span>
      </a>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
