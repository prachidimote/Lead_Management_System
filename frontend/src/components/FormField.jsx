export default function FormField({
  label,
  name,
  error,
  required = false,
  children,
  helpText,
}) {
  return (
    <div className="mb-3">
      {label && (
        <label htmlFor={name} className="form-label fw-medium">
          {label} {required && <span className="text-danger">*</span>}
        </label>
      )}
      {children}
      {helpText && !error && <div className="form-text">{helpText}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  );
}
