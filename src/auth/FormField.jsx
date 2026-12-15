// src/auth/FormField.jsx
// Labelled input with an optional hint and a per-field error, wired up for screen readers.

export default function FormField({ id, label, error, hint, ...inputProps }) {
  const hintId = hint ? `hint-${id}` : undefined
  const errorId = error ? `err-${id}` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <label>
      {label}
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...inputProps} />
      {hint && (
        <span className="form-hint" id={hintId}>
          {hint}
        </span>
      )}
      {error && (
        <span className="form-error" id={errorId}>
          {error}
        </span>
      )}
    </label>
  )
}
