"use client";

import { motion } from "framer-motion";
import { TrendingUp } from "lucide-react";

const StatCard = ({
  title,
  value,
  change,
  icon: Icon,
  trend = "up",
  description,
  className = "",
}) => {
  return (
    <motion.div
      className={`biz-stat-card ${className}`}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="stat-card-top">
        <span className="stat-card-title">{title}</span>

        {Icon && (
          <div className="stat-card-icon">
            <Icon size={21} />
          </div>
        )}
      </div>

      <h2 className="stat-card-value">{value}</h2>

      {(change || description) && (
        <div className="stat-card-footer">
          {change && (
            <span className={`stat-change stat-${trend}`}>
              <TrendingUp size={14} />
              {change}
            </span>
          )}

          {description && (
            <span className="stat-description">{description}</span>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default StatCard;