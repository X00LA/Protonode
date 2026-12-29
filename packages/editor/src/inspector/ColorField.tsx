export interface ColorFieldProps {
  label: string;
  value: string;
  onChange(color: string): void;
}

export function ColorField({ label, value, onChange }: ColorFieldProps) {
  return (
    <label className="pn-field pn-color-field">
      <span className="pn-field-label">{label}</span>
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
