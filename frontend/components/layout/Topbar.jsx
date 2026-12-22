
"use client";

import {
  Search,
  Bell,
  Menu,
  ChevronDown,
} from "lucide-react";
import Avatar from "@/components/ui/Avatar";

export default function Topbar({ onMenuClick }) {
  return (
    <header className="biz-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-menu-button"
          aria-label="Open navigation"
          onClick={onMenuClick}
        >
          <Menu size={22} />
        </button>

        <div>
          <p className="topbar-greeting">Welcome back!</p>
          <span className="topbar-subtitle">
            Here&apos;s what&apos;s happening with your business.
          </span>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="topbar-icon-button"
          aria-label="Search"
        >
          <Search size={19} />
        </button>

        <button
          type="button"
          className="topbar-icon-button notification-button"
          aria-label="Notifications"
        >
          <Bell size={19} />
          <span className="notification-dot" />
        </button>

        <div className="topbar-divider" />

        <button type="button" className="topbar-profile">
          <Avatar name="Business Owner" size="md" status="online" />

          <span className="topbar-profile-info">
            <strong>Business Owner</strong>
            <small>Administrator</small>
          </span>

          <ChevronDown size={16} />
        </button>
      </div>
    </header>
  );
}
