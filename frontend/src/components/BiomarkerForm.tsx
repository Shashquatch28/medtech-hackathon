import { FIELD_GROUPS, type Field } from "../labels";
import type { Biomarkers } from "../types";

type Values = Partial<Record<keyof Biomarkers, string>>;

/** Blank fields are left out of the request entirely. */
export function toBiomarkers(values: Values): Biomarkers {
  const out: Record<string, unknown> = {};
  for (const { fields } of FIELD_GROUPS) {
    for (const field of fields) {
      const raw = values[field.name];
      if (!raw) continue;
      out[field.name] = field.kind === "number" ? Number(raw) : field.kind === "yesno" ? raw === "yes" : raw;
    }
  }
  return out as Biomarkers;
}

function Control({ field, value, set }: { field: Field; value: string; set: (v: string) => void }) {
  if (field.kind === "number")
    return (
      <input
        type="number"
        inputMode="decimal"
        min={field.min}
        max={field.max}
        step={field.step === 1 ? "any" : field.step}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    );
  const options = field.kind === "sex" ? [["M", "Male"], ["F", "Female"]] : [["yes", "Yes"], ["no", "No"]];
  return (
    <select value={value} onChange={(e) => set(e.target.value)}>
      <option value="">Not recorded</option>
      {options.map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

export function BiomarkerForm({ values, onChange }: { values: Values; onChange: (v: Values) => void }) {
  return (
    <div className="space-y-5">
      {FIELD_GROUPS.map((group) => (
        <fieldset key={group.title}>
          <legend className="mb-2 font-bold">{group.title}</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {group.fields.map((field) => (
              <label key={field.name} className="flex flex-col justify-end text-base">
                <span>
                  {field.label}
                  {field.unit && <span className="text-muted"> ({field.unit})</span>}
                </span>
                <Control
                  field={field}
                  value={values[field.name] ?? ""}
                  set={(v) => onChange({ ...values, [field.name]: v })}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
