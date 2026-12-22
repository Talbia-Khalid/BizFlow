
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { apiRequest } from "@/services/api";

export default function DashboardLayout({ children }) {
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState("checking");

  useEffect(() => {
    let isMounted = true;

    const verifyAuthentication = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const data = await apiRequest("/auth/me");

        if (!data.user || data.user.role !== "business_owner") {
          throw new Error("Unauthorized account.");
        }

        localStorage.setItem("user", JSON.stringify(data.user));

        if (isMounted) {
          setAuthStatus("authenticated");
        }
      } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        if (isMounted) {
          router.replace("/login");
        }
      }
    };

    verifyAuthentication();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (authStatus === "checking") {
    return (
      <div className="dashboard-auth-loading">
        <div className="dashboard-auth-spinner" />
        <p>Verifying your account...</p>
      </div>
    );
  }

  if (authStatus !== "authenticated") {
    return null;
  }

  return (
    <div className={`dashboard-layout ${sidebarOpen ? "sidebar-open" : ""}`}>
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="dashboard-main">
        <Topbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
