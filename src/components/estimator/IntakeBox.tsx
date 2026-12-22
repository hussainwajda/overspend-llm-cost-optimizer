"use client";

import { useEffect, useState, type FormEvent } from "react";
import { formLineFromIntake, type FormLine } from "@/lib/form";
import type { IntakeResult } from "@/lib/intake/handle";
import { INTAKE_FAILURE_MESSAGES } from "@/lib/intake/messages";

export const MAX_DESCRIPTION_CHARS = 2000;
const STORAGE_KEY = "overspend:description:v1";

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month with a long system prompt, plus a nightly job that tags 200k tickets.";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; message: string }
  | { kind: "error"; message: string };

function loadDescription(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

type Props = {
  onFilled: (lines: FormLine[]) => void;
};

// "Describe your usage in plain English" box. The AI only fills in the form;
// the user reviews every value, and the cost engine does all the maths.
export function IntakeBox({ onFilled }: Props) {
  const [description, setDescription] = useState(loadDescription);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, description);
    } catch {
      // Not saved; the box still works.
    }
  }, [description]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus({ kind: "loading" });

    let result: IntakeResult;
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
        signal: AbortSignal.timeout(25_000),
      });
      result = (await response.json()) as IntakeResult;
    } catch {
      // Network error, timeout, or a non-JSON error page.
      result = { ok: false, reason: "failed" };
    }

    if (!result.ok) {
      setStatus({ kind: "error", message: INTAKE_FAILURE_MESSAGES[result.reason] ?? INTAKE_FAILURE_MESSAGES.failed });
      return;
    }

    onFilled(result.workloads.map(formLineFromIntake));
    const count = result.workloads.length;
    const skippedNote =
      result.skipped > 0 ? ` We skipped ${result.skipped} we couldn't read; add ${result.skipped === 1 ? "it" : "them"} by hand.` : "";
    setStatus({
      kind: "done",
      message: `Filled in ${count} workload${count === 1 ? "" : "s"} below. Check the fields marked "AI guess", then calculate.${skippedNote}`,
    });
  }

  const loading = status.kind === "loading";

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900/40"
    >
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor="intake-description" className="text-base font-semibold">
          Describe your usage in plain English
        </label>
        <span className="text-xs tabular-nums text-neutral-600 dark:text-neutral-400" aria-hidden="true">
          {description.length}/{MAX_DESCRIPTION_CHARS}
        </span>
      </div>
      <textarea
        id="intake-description"
        rows={3}
        maxLength={MAX_DESCRIPTION_CHARS}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder={EXAMPLE}
        aria-describedby="intake-hint intake-status"
        className="w-full resize-y rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
      />
      <p id="intake-hint" className="text-xs text-neutral-600 dark:text-neutral-400">
        Our AI turns this into the form below for you to check. It never does the maths, and you can
        always skip it and fill in the form yourself.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={loading || description.trim().length < 10}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          {loading ? "Reading your description…" : "Fill in the form for me"}
        </button>
      </div>
      <p
        id="intake-status"
        role="status"
        className={
          "text-sm " +
          (status.kind === "error"
            ? "text-red-800 dark:text-red-300"
            : "text-emerald-800 dark:text-emerald-300")
        }
      >
        {status.kind === "done" || status.kind === "error" ? status.message : ""}
      </p>
    </form>
  );
}
