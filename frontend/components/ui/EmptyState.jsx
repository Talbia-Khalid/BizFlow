"use client";

import { Inbox } from "lucide-react";
import Button from "./Button";

const EmptyState = ({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  description = "There is no data to display right now.",
  actionLabel,
  onAction,
  className = "",
}) => {
  return (
    <div className={`biz-empty-state ${className}`}>
      <div className="empty-state-icon">
        <Icon size={30} strokeWidth={1.6} />
      </div>

      <h3 className="empty-state-title">{title}</h3>

      <p className="empty-state-description">{description}</p>

      {actionLabel && onAction && (
        <Button onClick={onAction} size="md">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;