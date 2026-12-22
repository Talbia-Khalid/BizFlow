"use client";

import Button from "./Button";

const SectionHeader = ({
  title,
  description,
  actionLabel,
  onAction,
  actionIcon,
  className = "",
}) => {
  return (
    <div className={`biz-section-header ${className}`}>
      <div className="section-header-content">
        <h2 className="section-header-title">{title}</h2>

        {description && (
          <p className="section-header-description">{description}</p>
        )}
      </div>

      {actionLabel && onAction && (
        <Button
          size="sm"
          variant="secondary"
          icon={actionIcon}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default SectionHeader;