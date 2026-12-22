"use client";

const Tabs = ({
  tabs = [],
  activeTab,
  onChange,
  className = "",
}) => {
  return (
    <div className={`biz-tabs ${className}`} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.value}
          onClick={() => onChange?.(tab.value)}
          className={`biz-tab ${
            activeTab === tab.value ? "active" : ""
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

export default Tabs;