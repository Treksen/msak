import { useId, useState } from "react";

/** The positions most MSAK committees have. Anything else can be typed under "Other". */
export const COMMON_POSITIONS = [
  "Chairperson",
  "Vice Chairperson",
  "Chairlady",
  "Secretary",
  "Organizing Secretary",
  "Treasurer",
  "Media Chair",
  "Member Rep",
  "Choir Master/Mistress",
] as const;

const OTHER = "__other__";
const isCommon = (v: string) => (COMMON_POSITIONS as readonly string[]).some((p) => p.toLowerCase() === v.trim().toLowerCase());

/**
 * Pick a position from the list, or choose "Other (type it)" and type it.
 * Controlled: value / onChange carry the position text. With `name`, the text is also sent in a plain form.
 */
export function PositionInput({
  label = "Position",
  value,
  onChange,
  error,
  name,
  required,
  autoFocus,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  name?: string;
  required?: boolean;
  autoFocus?: boolean;
}) {
  const id = useId();
  // typing mode: chosen "Other", or editing a position that isn't in the list
  const [typing, setTyping] = useState(value.trim() !== "" && !isCommon(value));
  const selectValue = typing ? OTHER : (COMMON_POSITIONS.find((p) => p.toLowerCase() === value.trim().toLowerCase()) ?? "");

  return (
    <div>
      <label htmlFor={`${id}-pick`} className="field-label">
        {label}
      </label>
      <select
        id={`${id}-pick`}
        className="input"
        value={selectValue}
        required={required && !typing}
        autoFocus={autoFocus}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        onChange={(e) => {
          if (e.target.value === OTHER) {
            setTyping(true);
            onChange("");
          } else {
            setTyping(false);
            onChange(e.target.value);
          }
        }}
      >
        <option value="">Choose a position…</option>
        {COMMON_POSITIONS.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
        <option value={OTHER}>Other (type it)</option>
      </select>
      {typing && (
        <input
          className="input mt-2"
          aria-label={`${label}: type it`}
          placeholder="Type the position"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={100}
          minLength={2}
          required={required}
          autoFocus
        />
      )}
      {name && <input type="hidden" name={name} value={value} />}
      {error && (
        <p id={`${id}-err`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
