import type { FormEvent } from "react";
import type { FieldErrors, FormLine } from "@/lib/form";
import { LineEditor } from "./LineEditor";

export const MAX_LINES = 10;

type Props = {
  lines: FormLine[];
  errors: Record<string, FieldErrors>; // keyed by line id
  onChangeLine: (line: FormLine) => void;
  onAddLine: () => void;
  onRemoveLine: (id: string) => void;
  onSubmit: () => void;
};

export function WorkloadForm({ lines, errors, onChangeLine, onAddLine, onRemoveLine, onSubmit }: Props) {
  const hasErrors = Object.keys(errors).length > 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {hasErrors && (
        <p
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
        >
          Some values need fixing. They&apos;re marked in red below.
        </p>
      )}

      {lines.map((line, index) => (
        <LineEditor
          key={line.id}
          line={line}
          index={index}
          errors={errors[line.id] ?? {}}
          canRemove={lines.length > 1}
          onChange={onChangeLine}
          onRemove={() => onRemoveLine(line.id)}
        />
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
        >
          Calculate savings
        </button>
        {lines.length < MAX_LINES && (
          <button
            type="button"
            onClick={onAddLine}
            className="rounded-md border border-neutral-300 px-4 py-2.5 text-sm font-medium hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Add another workload
          </button>
        )}
      </div>
    </form>
  );
}
