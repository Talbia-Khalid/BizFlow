
"use client";

const Input = ({
  label,
  placeholder,
  type = "text",
  value,
  onChange,
  error,
  icon: Icon,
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
        {Icon && (
          <span className="biz-input-icon">
            <Icon size={18} />
          </span>
        )}

        <input
          id={name}
          name={name}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          disabled={disabled}
          required={required}
          className="biz-input"
        />
      </div>

      {error && <p className="biz-input-error">{error}</p>}
    </div>
  );
};

export default Input;