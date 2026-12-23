
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Menu,
  ChevronDown,
  X,
  CheckCheck,
  Package,
  LoaderCircle,
} from "lucide-react";

import Avatar from "@/components/ui/Avatar";
import { apiRequest } from "@/services/api";

export default function Topbar({ onMenuClick }) {
  const router = useRouter();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  // Search orders
  const handleSearch = (e) => {
    e.preventDefault();

    const query = searchTerm.trim();

    if (!query) return;

    router.push(
      `/dashboard/orders?search=${encodeURIComponent(query)}`
    );

    setSearchOpen(false);
    setSearchTerm("");
  };

  // Fetch real notifications from backend
 const fetchNotifications = useCallback(async () => {
  try {
    setNotificationsLoading(true);
    setNotificationError("");

    const data = await apiRequest("/notifications?limit=10");

    setNotifications(data.notifications || []);
    setUnreadCount(data.unreadCount || 0);

  } catch (error) {
    console.error("Failed to fetch notifications:", error);
    setNotificationError("Unable to load notifications.");

  } finally {
    setNotificationsLoading(false);
  }
}, []);

  // Load notifications and refresh every 30 seconds
 
useEffect(() => {
  const initialTimer = setTimeout(() => {
    fetchNotifications();
  }, 0);

  const interval = setInterval(() => {
    fetchNotifications();
  }, 30000);

  return () => {
    clearTimeout(initialTimer);
    clearInterval(interval);
  };
}, [fetchNotifications]);


  // Open notification dropdown
  const handleNotificationToggle = () => {
    const nextState = !notificationsOpen;

    setNotificationsOpen(nextState);

    if (nextState) {
      fetchNotifications();
    }
  };

  // Mark one notification as read
  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.isRead) {
        await apiRequest(
          `/notifications/${notification._id}/read`,
          {
            method: "PATCH",
          }
        );

        setNotifications((previous) =>
          previous.map((item) =>
            item._id === notification._id
              ? { ...item, isRead: true }
              : item
          )
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      setNotificationsOpen(false);

      const orderNumber = notification.order?.orderNumber;

      if (orderNumber) {
        router.push(
          `/dashboard/orders?search=${encodeURIComponent(orderNumber)}`
        );
      } else {
        router.push("/dashboard/orders");
      }

    } catch (error) {
      console.error("Failed to mark notification as read:", error);
      setNotificationError("Unable to open this notification.");
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    try {
      await apiRequest("/notifications/read-all", {
        method: "PATCH",
      });

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);

    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      setNotificationError("Unable to update notifications.");
    }
  };

  // Format notification date
  const formatNotificationDate = (date) => {
    if (!date) return "";

    const notificationDate = new Date(date);

    if (Number.isNaN(notificationDate.getTime())) return "";

    return notificationDate.toLocaleString("en-PK", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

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
        {/* Search */}
        {searchOpen && (
          <form
            className="topbar-search-form"
            onSubmit={handleSearch}
          >
            <Search size={17} />

            <input
              type="search"
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
            />

            <button
              type="button"
              aria-label="Close search"
              onClick={() => {
                setSearchOpen(false);
                setSearchTerm("");
              }}
            >
              <X size={17} />
            </button>
          </form>
        )}

        <button
          type="button"
          className="topbar-icon-button"
          aria-label="Search"
          onClick={() => setSearchOpen((open) => !open)}
        >
          <Search size={19} />
        </button>

        {/* Notifications */}
        <div className="topbar-notification-wrapper">
          <button
            type="button"
            className="topbar-icon-button notification-button"
            aria-label={`Notifications, ${unreadCount} unread`}
            aria-expanded={notificationsOpen}
            onClick={handleNotificationToggle}
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="topbar-notification-dropdown">
              <div className="notification-header">
                <div>
                  <h3>Notifications</h3>
                  <p>
                    {unreadCount > 0
                      ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                      : "You're all caught up"}
                  </p>
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notification-mark-all"
                    onClick={handleMarkAllAsRead}
                  >
                    <CheckCheck size={15} />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="notification-list">
                {notificationsLoading ? (
                  <div className="notification-empty">
                    <LoaderCircle size={22} className="notification-spinner" />
                    <p>Loading notifications...</p>
                  </div>
                ) : notificationError ? (
                  <div className="notification-empty">
                    <p>{notificationError}</p>

                    <button
                      type="button"
                      onClick={fetchNotifications}
                    >
                      Try again
                    </button>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="notification-empty">
                    <Bell size={28} />
                    <strong>No notifications yet</strong>
                    <p>New order updates will appear here.</p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      type="button"
                      key={notification._id}
                      className={`notification-item ${
                        notification.isRead ? "is-read" : "is-unread"
                      }`}
                      onClick={() =>
                        handleNotificationClick(notification)
                      }
                    >
                      <span className="notification-item-icon">
                        <Package size={18} />
                      </span>

                      <span className="notification-item-content">
                        <strong>{notification.title}</strong>

                        <span className="notification-message">
                          {notification.message}
                        </span>

                        <small>
                          {formatNotificationDate(notification.createdAt)}
                        </small>
                      </span>

                      {!notification.isRead && (
                        <span className="notification-unread-indicator" />
                      )}
                    </button>
                  ))
                )}
              </div>

              <div className="notification-footer">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(false);
                    router.push("/dashboard/orders");
                  }}
                >
                  View all orders
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="topbar-divider" />

        {/* Profile */}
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
