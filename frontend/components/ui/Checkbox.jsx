"use client";

const Checkbox = ({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className = "",
}) => {
  return (
    <label
      className={`biz-checkbox-wrapper ${disabled ? "checkbox-disabled" : ""} ${className}`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange?.(event.target.checked)}
        disabled={disabled}
        className="biz-checkbox"
      />

      <span className="checkbox-custom" />

      <span className="checkbox-text">
        {label && <span className="checkbox-label">{label}</span>}

        {description && (
          <span className="checkbox-description">{description}</span>
        )}
      </span>
    </label>
  );
};

export default Checkbox;