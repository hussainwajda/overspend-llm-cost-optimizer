"use client";

import { useEffect, useRef, useState } from "react";
import { buildReport, type Report } from "@/lib/engine/optimize";
import {
  newFormLine,
  parseFormLine,
  storedFormLinesSchema,
  type FieldErrors,
  type FormLine,
} from "@/lib/form";
import type { WorkloadLine } from "@/lib/workload";
import { IntakeBox } from "./IntakeBox";
import { ResultsView } from "@/components/results/ResultsView";
import { SaveAndShare } from "@/components/results/SaveAndShare";
import { MAX_LINES, WorkloadForm } from "./WorkloadForm";

// Bump the version if FormLine ever changes shape, so old saved data is ignored.
const STORAGE_KEY = "overspend:workload:v1";

// Prefixed so the id is also a valid CSS selector (it's reused in field ids).
function newId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  return `line-${random}`;
}

// Read the saved form from localStorage. Anything missing, broken or in an
// old format falls back to one fresh line. This component only ever runs in
// the browser (see EstimatorLoader), so localStorage is always defined here.
function loadSavedLines(): FormLine[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = storedFormLinesSchema.safeParse(JSON.parse(saved));
      if (parsed.success) return parsed.data;
    }
  } catch {
    // Private browsing or corrupted JSON: start fresh.
  }
  return [newFormLine(newId())];
}

export default function Estimator() {
  const [lines, setLines] = useState<FormLine[]>(loadSavedLines);
  const [errors, setErrors] = useState<Record<string, FieldErrors>>({});
  // The last calculation: the report, the exact lines it was built from (what
  // gets saved for a share link), and a counter that resets the save panel.
  const [result, setResult] = useState<{ report: Report; lines: WorkloadLine[]; run: number } | null>(null);
  const report = result?.report ?? null;
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  // Save the form on every change so it survives a page reload.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Storage full or blocked: the form still works, it just won't be remembered.
    }
  }, [lines]);

  // After a calculation, move focus to the results so keyboard and
  // screen-reader users land on them.
  useEffect(() => {
    if (report) resultsHeading.current?.focus();
  }, [report]);

  // The AI helper filled in the form: show its lines for review, clear old results.
  function fillFromIntake(filled: FormLine[]) {
    setLines(filled.slice(0, MAX_LINES));
    setErrors({});
    setResult(null);
  }

  function changeLine(updated: FormLine) {
    setLines((current) => current.map((line) => (line.id === updated.id ? updated : line)));
  }

  function addLine() {
    setLines((current) => (current.length < MAX_LINES ? [...current, newFormLine(newId())] : current));
  }

  function removeLine(id: string) {
    setLines((current) => (current.length > 1 ? current.filter((line) => line.id !== id) : current));
    setErrors((current) => {
      const rest = { ...current };
      delete rest[id];
      return rest;
    });
  }

  function calculate() {
    const valid: WorkloadLine[] = [];
    const newErrors: Record<string, FieldErrors> = {};

    for (const line of lines) {
      const result = parseFormLine(line);
      if (result.ok) valid.push(result.line);
      else newErrors[line.id] = result.errors;
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      setResult(null);
      return;
    }
    setResult({ report: buildReport(valid), lines: valid, run: (result?.run ?? 0) + 1 });
  }

  return (
    <div className="flex flex-col gap-10">
      <IntakeBox onFilled={fillFromIntake} />
      <WorkloadForm
        lines={lines}
        errors={errors}
        onChangeLine={changeLine}
        onAddLine={addLine}
        onRemoveLine={removeLine}
        onSubmit={calculate}
      />
      {result && (
        <ResultsView
          headingRef={resultsHeading}
          report={result.report}
          actions={<SaveAndShare key={result.run} lines={result.lines} report={result.report} />}
        />
      )}
    </div>
  );
}
