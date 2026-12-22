
const Badge = ({
  children,
  variant = "default",
  size = "md",
  dot = false,
  className = "",
}) => {
  const variants = {
    default: "badge-default",
    success: "badge-success",
    warning: "badge-warning",
    danger: "badge-danger",
    info: "badge-info",
    purple: "badge-purple",
  };

  const sizes = {
    sm: "badge-sm",
    md: "badge-md",
    lg: "badge-lg",
  };

  return (
    <span
      className={`biz-badge ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {dot && <span className="badge-dot" />}
      {children}
    </span>
  );
};

export default Badge;