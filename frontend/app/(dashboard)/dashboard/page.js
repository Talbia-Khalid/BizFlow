
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  DollarSign,
  Users,
  Package,
  TrendingUp,
  ArrowUpRight,
  Clock,
  AlertTriangle,
  Store,
} from "lucide-react";

import { apiRequest } from "@/services/api";
import StatCard from "@/components/ui/StatCard";
import GlassCard from "@/components/ui/GlassCard";
import Badge from "@/components/ui/Badge";
import SectionHeader from "@/components/ui/SectionHeader";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatNumber = (number) =>
  new Intl.NumberFormat("en-PK").format(number || 0);

const statusVariant = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  ready: "success",
  shipped: "info",
  delivered: "success",
  cancelled: "danger",
};

const statusLabel = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  ready: "Ready",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function DashboardPage() {
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState("");
  const [dashboard, setDashboard] = useState(null);

  const [businessLoading, setBusinessLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const [error, setError] = useState("");
  const [businessMessage, setBusinessMessage] = useState("");

  // Load businesses belonging to the logged-in owner
  useEffect(() => {
    const loadBusinesses = async () => {
      try {
        setBusinessLoading(true);
        setError("");

        const data = await apiRequest("/businesses/my-businesses");

        const ownedBusinesses = data.businesses || [];
        setBusinesses(ownedBusinesses);

        const approvedBusinesses = ownedBusinesses.filter(
          (business) =>
            business.status === "approved" &&
            business.isActive === true
        );

        if (approvedBusinesses.length === 0) {
          setBusinessMessage(
            "You don't have an approved and active business yet."
          );
          return;
        }

        setSelectedBusinessId(String(approvedBusinesses[0]._id));
      } catch (err) {
        setError(err.message || "Unable to load your businesses.");
      } finally {
        setBusinessLoading(false);
      }
    };

    loadBusinesses();
  }, []);

  // Load dashboard statistics for the selected business
  useEffect(() => {
    if (!selectedBusinessId) return;

    let isMounted = true;

    const loadDashboard = async () => {
      try {
        setDashboardLoading(true);
        setError("");
        setDashboard(null);

        const data = await apiRequest(
          `/business-dashboard/${selectedBusinessId}`
        );

        if (isMounted) {
          setDashboard(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load dashboard statistics.");
        }
      } finally {
        if (isMounted) {
          setDashboardLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [selectedBusinessId]);

  if (businessLoading) {
    return (
      <div className="dashboard-home">
        <p>Loading your businesses...</p>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="dashboard-home">
        <SectionHeader
          title="Business Overview"
          description="Your business dashboard."
        />
        <GlassCard className="dashboard-panel" hover={false}>
          <p>{error}</p>
        </GlassCard>
      </div>
    );
  }

  if (businessMessage) {
    return (
      <div className="dashboard-home">
        <SectionHeader
          title="Business Overview"
          description="Your business dashboard."
        />

        <GlassCard className="dashboard-panel" hover={false}>
          <Store size={30} />
          <h3>No active business available</h3>
          <p>{businessMessage}</p>

          {businesses.map((business) => (
            <p key={business._id}>
              {business.name} — {business.status}
            </p>
          ))}
        </GlassCard>
      </div>
    );
  }

  const stats = dashboard?.stats;
  const recentOrders = dashboard?.recentOrders || [];

  const revenueGrowth = stats?.revenueGrowth;

  return (
    <div className="dashboard-home">
      <SectionHeader
        title="Business Overview"
        description="Monitor your business performance and recent activity."
      />

      {businesses.filter(
        (business) =>
          business.status === "approved" && business.isActive
      ).length > 1 && (
        <div className="business-selector">
          <label htmlFor="businessSelect">Select Business</label>
          <select
            id="businessSelect"
            value={selectedBusinessId}
            onChange={(e) => setSelectedBusinessId(e.target.value)}
          >
            {businesses
              .filter(
                (business) =>
                  business.status === "approved" && business.isActive
              )
              .map((business) => (
                <option key={business._id} value={business._id}>
                  {business.name}
                </option>
              ))}
          </select>
        </div>
      )}

      {error && (
        <GlassCard className="dashboard-panel" hover={false}>
          <p>{error}</p>
        </GlassCard>
      )}

      {dashboardLoading && (
        <GlassCard className="dashboard-panel" hover={false}>
          <p>Loading business statistics...</p>
        </GlassCard>
      )}

      {stats && !dashboardLoading && (
        <>
          <div className="dashboard-stats-grid">
            <StatCard
              title="Total Revenue"
              value={formatCurrency(stats.totalRevenue)}
              description="Excluding cancelled orders"
              icon={DollarSign}
            />

            <StatCard
              title="Total Orders"
              value={formatNumber(stats.totalOrders)}
              description="All orders placed"
              icon={ShoppingBag}
            />

            <StatCard
              title="Total Customers"
              value={formatNumber(stats.totalCustomers)}
              description="Unique customers"
              icon={Users}
            />

            <StatCard
              title="Products"
              value={formatNumber(stats.totalProducts)}
              description="Active listed products"
              icon={Package}
            />

            <StatCard
              title="Low Stock"
              value={formatNumber(stats.lowStockProducts)}
              description="Products needing restock"
              icon={AlertTriangle}
            />
          </div>

          <div className="dashboard-content-grid">
            <GlassCard className="dashboard-panel" hover={false}>
              <div className="panel-heading">
                <div>
                  <h3>Recent Orders</h3>
                  <p>Latest transactions from your business</p>
                </div>

                <Link
                  href="/dashboard/orders"
                  className="panel-action"
                >
                  View all <ArrowUpRight size={15} />
                </Link>
              </div>

              <div className="orders-list">
                {recentOrders.length === 0 ? (
                  <p>No orders have been placed yet.</p>
                ) : (
                  recentOrders.map((order) => {
                    const status = order.status?.toLowerCase();

                    return (
                      <div
                        className="order-row"
                        key={order._id}
                      >
                        <div className="order-main">
                          <span className="order-id">
                            {order.orderNumber || order._id}
                          </span>

                          <span className="order-customer">
                            {order.customerName || "Customer"}
                          </span>
                        </div>

                        <strong className="order-amount">
                          {formatCurrency(order.totalAmount)}
                        </strong>

                        <Badge
                          variant={statusVariant[status] || "warning"}
                          size="sm"
                        >
                          {statusLabel[status] || status || "Unknown"}
                        </Badge>
                      </div>
                    );
                  })
                )}
              </div>
            </GlassCard>

            <GlassCard
              className="dashboard-panel activity-panel"
              hover={false}
            >
              <div className="panel-heading">
                <div>
                  <h3>Business Activity</h3>
                  <p>Your workspace at a glance</p>
                </div>

                <Clock size={19} className="panel-heading-icon" />
              </div>

              <div className="activity-highlight">
                <div className="activity-icon">
                  <TrendingUp size={22} />
                </div>

                <div>
                  <span>Revenue Growth</span>

                  <h2>
                    {revenueGrowth === null
                      ? "N/A"
                      : `${revenueGrowth > 0 ? "+" : ""}${revenueGrowth}%`}
                  </h2>

                  <p>Compared with the previous month</p>
                </div>
              </div>

              <div className="activity-footer">
                <span>Low-stock products</span>
                <Badge
                  variant={
                    stats.lowStockProducts > 0 ? "warning" : "success"
                  }
                >
                  {stats.lowStockProducts > 0
                    ? "Restock needed"
                    : "Stock healthy"}
                </Badge>
              </div>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}
