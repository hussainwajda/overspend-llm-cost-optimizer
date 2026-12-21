import { defaultModelFor, type FieldErrors, type FormLine } from "@/lib/form";
import { getModelsByProvider } from "@/lib/pricing/models";
import {
  PROVIDER_LABELS,
  PROVIDERS,
  QUALITY_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_LABELS,
  TASK_TYPES,
  type Provider,
  type QualityRequirement,
  type TaskType,
} from "@/lib/types";
import { NumberField, SelectField } from "./fields";

type Props = {
  line: FormLine;
  index: number;
  errors: FieldErrors;
  canRemove: boolean;
  onChange: (line: FormLine) => void;
  onRemove: () => void;
};

// One workload line, e.g. "support bot on GPT-6.3 Astra".
export function LineEditor({ line, index, errors, canRemove, onChange, onRemove }: Props) {
  const id = (field: keyof FormLine) => `${line.id}-${field}`;

  function update<K extends keyof FormLine>(field: K, value: FormLine[K]) {
    onChange({ ...line, [field]: value });
  }

  function changeProvider(provider: Provider) {
    // A model only exists under one provider, so reset it to that provider's flagship.
    onChange({ ...line, provider, modelId: defaultModelFor(provider) });
  }

  return (
    // The legend must be the fieldset's first child so screen readers announce it.
    <fieldset className="relative rounded-lg border border-neutral-200 p-4 sm:p-5 dark:border-neutral-800">
      <legend className="sr-only">Workload {index + 1}</legend>
      <p aria-hidden="true" className="mb-4 text-base font-semibold">
        Workload {index + 1}
      </p>
      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-3 top-3 rounded-md px-2 py-1 text-sm text-neutral-600 underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-emerald-600 sm:right-4 sm:top-4 dark:text-neutral-400"
        >
          Remove<span className="sr-only"> workload {index + 1}</span>
        </button>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          id={id("provider")}
          label="Provider"
          value={line.provider}
          onChange={(value) => changeProvider(value as Provider)}
        >
          {PROVIDERS.map((provider) => (
            <option key={provider} value={provider}>
              {PROVIDER_LABELS[provider]}
            </option>
          ))}
        </SelectField>

        <SelectField
          id={id("modelId")}
          label="Model"
          error={errors.modelId}
          value={line.modelId}
          onChange={(value) => update("modelId", value)}
        >
          {getModelsByProvider(line.provider).map((model) => (
            <option key={model.id} value={model.id}>
              {model.name}
            </option>
          ))}
        </SelectField>

        <SelectField
          id={id("taskType")}
          label="Task"
          value={line.taskType}
          onChange={(value) => update("taskType", value as TaskType)}
        >
          {TASK_TYPES.map((task) => (
            <option key={task} value={task}>
              {TASK_LABELS[task]}
            </option>
          ))}
        </SelectField>

        <SelectField
          id={id("quality")}
          label="Quality needed"
          value={line.quality}
          onChange={(value) => update("quality", value as QualityRequirement)}
        >
          {QUALITY_REQUIREMENTS.map((quality) => (
            <option key={quality} value={quality}>
              {QUALITY_LABELS[quality]}
            </option>
          ))}
        </SelectField>

        <NumberField
          id={id("requestsPerMonth")}
          label="Requests per month"
          error={errors.requestsPerMonth}
          value={line.requestsPerMonth}
          onChange={(value) => update("requestsPerMonth", value)}
        />

        <NumberField
          id={id("avgInputTokens")}
          label="Input tokens per request"
          hint="Average, including system prompt and context."
          error={errors.avgInputTokens}
          value={line.avgInputTokens}
          onChange={(value) => update("avgInputTokens", value)}
        />

        <NumberField
          id={id("avgOutputTokens")}
          label="Output tokens per request"
          error={errors.avgOutputTokens}
          value={line.avgOutputTokens}
          onChange={(value) => update("avgOutputTokens", value)}
        />

        <NumberField
          id={id("cachedPrefixPercent")}
          label="Repeated prefix"
          hint="Share of input that's identical every time (system prompt, shared docs)."
          suffix="%"
          error={errors.cachedPrefixPercent}
          value={line.cachedPrefixPercent}
          onChange={(value) => update("cachedPrefixPercent", value)}
        />

        <NumberField
          id={id("batchablePercent")}
          label="Can wait 24 hours"
          hint="Share of requests that could run as an overnight batch."
          suffix="%"
          error={errors.batchablePercent}
          value={line.batchablePercent}
          onChange={(value) => update("batchablePercent", value)}
        />
      </div>
    </fieldset>
  );
}
