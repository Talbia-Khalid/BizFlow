"use client";

import { motion } from "framer-motion";

const ProgressBar = ({
  value = 0,
  label,
  showValue = true,
  variant = "olive",
  size = "md",
  className = "",
}) => {
  const variants = {
    olive: "#778365",
    champagne: "#b69f70",
    success: "#71966a",
    warning: "#d3a45e",
    danger: "#c77c72",
  };

  const sizes = {
    sm: "progress-sm",
    md: "progress-md",
    lg: "progress-lg",
  };

  const progress = Math.min(100, Math.max(0, value));

  return (
    <div className={`biz-progress-wrapper ${className}`}>
      {(label || showValue) && (
        <div className="progress-header">
          {label && <span className="progress-label">{label}</span>}

          {showValue && (
            <span className="progress-value">{progress}%</span>
          )}
        </div>
      )}

      <div
        className={`biz-progress-track ${sizes[size]}`}
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || "Progress"}
      >
        <motion.div
          className="biz-progress-fill"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          style={{ backgroundColor: variants[variant] || variants.olive }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;