import { AlertIcon } from "./Icons.jsx";

// A labelled input with an error message underneath.
// aria-invalid and aria-describedby let screen readers announce the error.
export default function FormField({ id, label, error, hint, children, ...inputProps }) {
  const errorId = id + "-error";
  const hintId = id + "-hint";
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ");

  return (
    <div className={error ? "field has-error" : "field"}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="field-control">
        <input
          id={id}
          name={id}
          className="field-input"
          aria-invalid={error ? "true" : "false"}
          aria-describedby={describedBy || undefined}
          {...inputProps}
        />
        {children}
      </div>
      {hint && !error && (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={errorId}>
          <AlertIcon />
          {error}
        </p>
      )}
    </div>
  );
}
