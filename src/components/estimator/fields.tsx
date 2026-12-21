import type { ReactNode } from "react";

// Small form building blocks. Each one wires its label, hint and error
// message to the input with ids, so screen readers announce all three.

type BaseProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function HintAndError({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-neutral-600 dark:text-neutral-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </>
  );
}

const inputClasses =
  "w-full rounded-md border bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm " +
  "focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:bg-neutral-900 dark:text-neutral-100 ";

function borderFor(error?: string): string {
  return error
    ? "border-red-600 dark:border-red-500"
    : "border-neutral-300 dark:border-neutral-700";
}

type TextFieldProps = BaseProps & {
  value: string;
  onChange: (value: string) => void;
  suffix?: string; // e.g. "%"
};

// A text box for numbers. We use type="text" with a numeric keyboard so
// people can type "40,000"; the value is checked when the form is submitted.
export function NumberField({ id, label, hint, error, value, onChange, suffix }: TextFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={inputClasses + borderFor(error) + (suffix ? " pr-8" : "")}
        />
        {suffix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-neutral-500"
          >
            {suffix}
          </span>
        )}
      </div>
      <HintAndError id={id} hint={hint} error={error} />
    </div>
  );
}

type SelectFieldProps = BaseProps & {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode; // <option> elements
};

export function SelectField({ id, label, hint, error, value, onChange, children }: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={inputClasses + borderFor(error)}
      >
        {children}
      </select>
      <HintAndError id={id} hint={hint} error={error} />
    </div>
  );
}
