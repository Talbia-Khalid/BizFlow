"use client";

const Tooltip = ({
  text,
  children,
  position = "top",
  className = "",
}) => {
  return (
    <span className={`biz-tooltip-wrapper ${className}`}>
      {children}

      <span
        className={`biz-tooltip biz-tooltip-${position}`}
        role="tooltip"
      >
        {text}
      </span>
    </span>
  );
};

export default Tooltip;