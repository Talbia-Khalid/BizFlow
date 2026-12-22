"use client";

import { LoaderCircle } from "lucide-react";

const Spinner = ({
  size = "md",
  label = "Loading...",
  color = "olive",
  className = "",
}) => {
  const sizes = {
    sm: 18,
    md: 26,
    lg: 38,
    xl: 52,
  };

  const colors = {
    olive: "#778365",
    champagne: "#b69f70",
    white: "#ffffff",
  };

  return (
    <div
      className={`biz-spinner ${className}`}
      role="status"
      aria-label={label}
    >
      <LoaderCircle
        size={sizes[size]}
        color={colors[color]}
        strokeWidth={2.5}
        className="spinner-icon"
      />

      {label && <span>{label}</span>}
    </div>
  );
};

export default Spinner;