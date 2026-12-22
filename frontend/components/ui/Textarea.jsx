"use client";

const Textarea = ({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  error,
  disabled = false,
  required = false,
  name,
  className = "",
}) => {
  return (
    <div className={`biz-input-wrapper ${className}`}>
      {label && (
        <label className="biz-input-label" htmlFor={name}>
          {label}
          {required && <span className="input-required"> *</span>}
        </label>
      )}

      <div className={`biz-textarea-container ${error ? "has-error" : ""}`}>
        <textarea
          id={name}
          name={name}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          placeholder={placeholder}
          rows={rows}
          disabled={disabled}
          required={required}
          className="biz-textarea"
        />
      </div>

      {error && <p className="biz-input-error">{error}</p>}
    </div>
  );
};

export default Textarea;