import type { ReactNode } from "react";

// Small form building blocks. Each one wires its label, hint, "AI guess" note
// and error message to the input with ids, so screen readers announce them all.

type BaseProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  guessed?: boolean; // the AI helper assumed this value
};

const GUESS_NOTE = "AI guess: check this value.";

function describedBy({ id, hint, error, guessed }: BaseProps): string | undefined {
  const ids = [
    guessed ? `${id}-guess` : null,
    hint ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function Label({ id, label, guessed }: BaseProps) {
  return (
    <div className="flex items-start justify-between gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {guessed && (
        <span
          id={`${id}-guess`}
          className="shrink-0 whitespace-nowrap rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-100"
        >
          <span aria-hidden="true">AI guess</span>
          <span className="sr-only">{GUESS_NOTE}</span>
        </span>
      )}
    </div>
  );
}

function HintAndError({ id, hint, error }: BaseProps) {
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

function borderFor({ error, guessed }: BaseProps): string {
  if (error) return "border-red-600 dark:border-red-500";
  if (guessed) return "border-amber-500 dark:border-amber-500";
  return "border-neutral-300 dark:border-neutral-700";
}

type InputProps = BaseProps & {
  value: string;
  onChange: (value: string) => void;
};

type NumberFieldProps = InputProps & { suffix?: string }; // e.g. "%"

// A text box for numbers. We use type="text" with a numeric keyboard so
// people can type "40,000"; the value is checked when the form is submitted.
export function NumberField(props: NumberFieldProps) {
  const { id, error, value, onChange, suffix } = props;
  return (
    <div className="flex flex-col gap-1">
      <Label {...props} />
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(props)}
          className={inputClasses + borderFor(props) + (suffix ? " pr-8" : "")}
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
      <HintAndError {...props} />
    </div>
  );
}

type TextFieldProps = InputProps & {
  placeholder?: string;
  maxLength?: number;
  type?: "text" | "email";
  autoComplete?: string; // e.g. "email", "organization"
  required?: boolean;
};

// A plain text box, e.g. the workload's name or an email address.
export function TextField(props: TextFieldProps) {
  const { id, error, value, onChange, placeholder, maxLength, type = "text", autoComplete = "off", required } = props;
  return (
    <div className="flex flex-col gap-1">
      <Label {...props} />
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        required={required}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(props)}
        className={inputClasses + borderFor(props)}
      />
      <HintAndError {...props} />
    </div>
  );
}

export function SelectField(props: InputProps & { children: ReactNode }) {
  const { id, error, value, onChange, children } = props;
  return (
    <div className="flex flex-col gap-1">
      <Label {...props} />
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(props)}
        className={inputClasses + borderFor(props)}
      >
        {children}
      </select>
      <HintAndError {...props} />
    </div>
  );
}
