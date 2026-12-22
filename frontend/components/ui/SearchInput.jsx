"use client";

import { Search, X } from "lucide-react";

const SearchInput = ({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}) => {
  return (
    <div className={`biz-search-wrapper ${className}`}>
      <Search size={19} className="search-icon" />

      <input
        type="search"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        className="biz-search-input"
      />

      {value && (
        <button
          type="button"
          className="search-clear"
          onClick={() => onChange?.("")}
          aria-label="Clear search"
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
};

export default SearchInput;