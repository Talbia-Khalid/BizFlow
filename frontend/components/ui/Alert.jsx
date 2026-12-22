"use client";

import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  X,
} from "lucide-react";

const Alert = ({
  title,
  message,
  variant = "info",
  dismissible = false,
  onClose,
  className = "",
}) => {
  const variants = {
    success: {
      icon: CheckCircle2,
      className: "alert-success",
    },
    warning: {
      icon: AlertTriangle,
      className: "alert-warning",
    },
    danger: {
      icon: XCircle,
      className: "alert-danger",
    },
    info: {
      icon: Info,
      className: "alert-info",
    },
  };

  const selected = variants[variant] || variants.info;
  const Icon = selected.icon;

  return (
    <div
      className={`biz-alert ${selected.className} ${className}`}
      role="alert"
    >
      <Icon size={21} className="alert-icon" />

      <div className="alert-body">
        {title && <h4 className="alert-title">{title}</h4>}
        {message && <p className="alert-message">{message}</p>}
      </div>

      {dismissible && (
        <button
          type="button"
          className="alert-close"
          onClick={onClose}
          aria-label="Dismiss alert"
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
};

export default Alert;