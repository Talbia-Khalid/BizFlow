"use client";

const Select = ({
  label,
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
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

      <div className={`biz-input-container ${error ? "has-error" : ""}`}>
        <select
          id={name}
          name={name}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          disabled={disabled}
          required={required}
          className="biz-input biz-select"
        >
          <option value="">{placeholder}</option>

          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="select-arrow">⌄</span>
      </div>

      {error && <p className="biz-input-error">{error}</p>}
    </div>
  );
};

export default Select;