"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const Dropdown = ({
  trigger = "Actions",
  items = [],
  align = "right",
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (item) => {
    if (item.disabled) return;

    item.onClick?.();
    setIsOpen(false);
  };

  return (
    <div className={`biz-dropdown ${className}`}>
      <button
        type="button"
        className="dropdown-trigger"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
      >
        {trigger}
        <ChevronDown
          size={16}
          className={isOpen ? "dropdown-chevron open" : "dropdown-chevron"}
        />
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            className="dropdown-backdrop"
            aria-label="Close dropdown"
            onClick={() => setIsOpen(false)}
          />

          <div className={`dropdown-menu dropdown-${align}`}>
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={item.disabled}
                onClick={() => handleSelect(item)}
                className={`dropdown-item ${
                  item.danger ? "dropdown-item-danger" : ""
                }`}
              >
                {item.icon && <item.icon size={16} />}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default Dropdown;