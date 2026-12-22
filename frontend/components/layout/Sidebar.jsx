
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Receipt,
  BarChart3,
  Settings,
  Store,
  ChevronLeft,
  X,
  LogOut,
} from "lucide-react";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Orders", href: "/dashboard/orders", icon: ShoppingCart },
  { label: "Products", href: "/dashboard/products", icon: Package },
  { label: "Customers", href: "/dashboard/customers", icon: Users },
  { label: "Invoices", href: "/dashboard/invoices", icon: Receipt },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
];

export default function Sidebar({ isOpen, onClose }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    onClose?.();
    router.replace("/login");
  };

  return (
    <aside className={`biz-sidebar ${isOpen ? "biz-sidebar-open" : ""}`}>
      <div className="sidebar-mobile-header">
        <span>Menu</span>

        <button
          type="button"
          className="sidebar-close-button"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={21} />
        </button>
      </div>

      <Link
        href="/dashboard"
        className="sidebar-brand"
        onClick={onClose}
      >
        <div className="sidebar-brand-icon">
          <Store size={23} />
        </div>

        <div className="sidebar-brand-text">
          <span className="sidebar-brand-name">BizFlow</span>
          <span className="sidebar-brand-caption">
            BUSINESS MANAGEMENT
          </span>
        </div>
      </Link>

      <div className="sidebar-section-label">WORKSPACE</div>

      <nav className="sidebar-navigation">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/dashboard"
              ? pathname === item.href
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`sidebar-link ${
                active ? "sidebar-link-active" : ""
              }`}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <Link
          href="/dashboard/settings"
          onClick={onClose}
          className={`sidebar-link ${
            pathname.startsWith("/dashboard/settings")
              ? "sidebar-link-active"
              : ""
          }`}
        >
          <Settings size={19} strokeWidth={1.8} />
          <span>Settings</span>
        </Link>

        <button
          type="button"
          className="sidebar-link sidebar-logout-button"
          onClick={handleLogout}
        >
          <LogOut size={19} strokeWidth={1.8} />
          <span>Logout</span>
        </button>

        <div className="sidebar-business-card">
          <div className="business-card-icon">
            <Store size={18} />
          </div>

          <div>
            <p>My Business</p>
            <span>Workspace</span>
          </div>

          <ChevronLeft size={16} />
        </div>
      </div>
    </aside>
  );
}
