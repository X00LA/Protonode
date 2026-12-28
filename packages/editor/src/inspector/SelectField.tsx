export interface SelectFieldProps<T extends string> {
  label: string;
  value: T;
  options: readonly T[];
  optionLabels: Readonly<Record<T, string>>;
  onChange(value: T): void;
}

export function SelectField<T extends string>({ label, value, options, optionLabels, onChange }: SelectFieldProps<T>) {
  return (
    <label className="pn-field">
      <span className="pn-field-label">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {optionLabels[option]}
          </option>
        ))}
      </select>
    </label>
  );
}
