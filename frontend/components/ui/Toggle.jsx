"use client";

const Toggle = ({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className = "",
}) => {
  return (
    <label className={`biz-toggle-wrapper ${className}`}>
      <span className="toggle-text">
        {label && <span className="toggle-label">{label}</span>}

        {description && (
          <span className="toggle-description">{description}</span>
        )}
      </span>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={`biz-toggle ${checked ? "toggle-active" : ""}`}
      >
        <span className="toggle-thumb" />
      </button>
    </label>
  );
};

export default Toggle;