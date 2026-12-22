
"use client";

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

const Button = ({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon: Icon,
  type = "button",
  onClick,
  className = "",
}) => {
  const variants = {
    primary: "button-primary",
    secondary: "button-secondary",
    outline: "button-outline",
    ghost: "button-ghost",
    danger: "button-danger",
  };

  const sizes = {
    sm: "button-sm",
    md: "button-md",
    lg: "button-lg",
  };

  return (
    <motion.button
      type={type}
      whileHover={!disabled && !loading ? { y: -2, scale: 1.02 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.97 } : {}}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      disabled={disabled || loading}
      className={`biz-button ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading ? (
        <Loader2 size={18} className="button-spinner" />
      ) : Icon ? (
        <Icon size={18} />
      ) : null}

      {children}
    </motion.button>
  );
};

export default Button;