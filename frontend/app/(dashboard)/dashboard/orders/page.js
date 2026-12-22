
"use client";

import { useEffect, useState } from "react";
import {
  ShoppingBag,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Package,
} from "lucide-react";

import { apiRequest } from "@/services/api";
import GlassCard from "@/components/ui/GlassCard";
import Badge from "@/components/ui/Badge";
import SectionHeader from "@/components/ui/SectionHeader";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date) =>
  new Date(date).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const statusVariant = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  ready: "success",
  shipped: "info",
  delivered: "success",
  cancelled: "danger",
};

export default function OrdersPage() {
  const [businesses, setBusinesses] = useState([]);
  const [businessId, setBusinessId] = useState("");

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalOrders: 0,
    limit: 10,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const [loadingBusinesses, setLoadingBusinesses] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  // Load approved businesses
  useEffect(() => {
    const loadBusinesses = async () => {
      try {
        const data = await apiRequest("/businesses/my-businesses");

        const approved = (data.businesses || []).filter(
          (business) =>
            business.status === "approved" &&
            business.isActive === true
        );

        setBusinesses(approved);

        if (approved.length > 0) {
          setBusinessId(String(approved[0]._id));
        }
      } catch (err) {
        setError(err.message || "Unable to load businesses.");
      } finally {
        setLoadingBusinesses(false);
      }
    };

    loadBusinesses();
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load orders whenever filters or page change
  useEffect(() => {
    if (!businessId) return;

    let isMounted = true;

    const loadOrders = async () => {
      try {
        setLoadingOrders(true);
        setError("");

        const query = new URLSearchParams({
          search,
          status,
          page: String(page),
          limit: "10",
        });

        const data = await apiRequest(
          `/orders/${businessId}?${query.toString()}`
        );

        if (isMounted) {
          setOrders(data.orders || []);
          setPagination(data.pagination);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load orders.");
          setOrders([]);
        }
      } finally {
        if (isMounted) {
          setLoadingOrders(false);
        }
      }
    };

    loadOrders();

    return () => {
      isMounted = false;
    };
  }, [businessId, search, status, page]);

  const handleRefresh = () => {
    setPage((current) => current);
    setSearchInput((current) => current);
    
    // Re-fetch by changing the current page state
    setLoadingOrders(true);
    apiRequest(
      `/orders/${businessId}?${new URLSearchParams({
        search,
        status,
        page: String(page),
        limit: "10",
      }).toString()}`
    )
      .then((data) => {
        setOrders(data.orders || []);
        setPagination(data.pagination);
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingOrders(false));
  };

  if (loadingBusinesses) {
    return <p>Loading your businesses...</p>;
  }

  if (businesses.length === 0) {
    return (
      <div className="orders-page">
        <SectionHeader
          title="Orders"
          description="Manage customer orders for your business."
        />
        <GlassCard hover={false}>
          No approved and active business was found.
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <SectionHeader
        title="Orders"
        description="View, search and monitor customer orders."
      />

      {businesses.length > 1 && (
        <div className="orders-toolbar">
          <label htmlFor="ordersBusiness">Business</label>
          <select
            id="ordersBusiness"
            value={businessId}
            onChange={(e) => {
              setBusinessId(e.target.value);
              setPage(1);
            }}
          >
            {businesses.map((business) => (
              <option key={business._id} value={business._id}>
                {business.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="orders-summary">
        <GlassCard hover={false} className="orders-summary-card">
          <ShoppingBag size={22} />
          <div>
            <span>Total matching orders</span>
            <strong>{pagination.totalOrders}</strong>
          </div>
        </GlassCard>
      </div>

      <GlassCard className="orders-panel" hover={false}>
        <div className="orders-controls">
          <div className="orders-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search order number or customer..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter orders by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="ready">Ready</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="button"
            className="orders-refresh"
            onClick={handleRefresh}
            disabled={loadingOrders}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && <p className="orders-error">{error}</p>}

        {loadingOrders ? (
          <div className="orders-empty">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="orders-empty">
            <Package size={35} />
            <strong>No orders found</strong>
            <span>Try changing your search or status filter.</span>
          </div>
        ) : (
          <>
            <div className="orders-table-wrapper">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <strong>{order.orderNumber}</strong>
                      </td>

                      <td>
                        <strong>{order.customerName}</strong>
                        <small>{order.customerEmail}</small>
                      </td>

                      <td>
                        {order.items.reduce(
                          (total, item) => total + item.quantity,
                          0
                        )}
                      </td>

                      <td>
                        <strong>
                          {formatCurrency(order.totalAmount)}
                        </strong>
                      </td>

                      <td>
                        {order.paymentMethod === "cash_on_delivery"
                          ? "Cash on delivery"
                          : "Online"}
                      </td>

                      <td>
                        <Badge
                          variant={statusVariant[order.status] || "warning"}
                        >
                          {order.status}
                        </Badge>
                      </td>

                      <td>{formatDate(order.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="orders-pagination">
              <span>
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>

              <div>
                <button
                  type="button"
                  disabled={page <= 1 || loadingOrders}
                  onClick={() => setPage((current) => current - 1)}
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    page >= pagination.totalPages || loadingOrders
                  }
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        )}
      </GlassCard>
    </div>
  );
}
