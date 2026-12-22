
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  ShoppingBag,
  Wallet,
  Mail,
  Phone,
  UserRound,
  ChevronDown,
} from "lucide-react";

import { apiRequest } from "@/services/api";
import GlassCard from "@/components/ui/GlassCard";
import SectionHeader from "@/components/ui/SectionHeader";

import styles from "./customers.module.css";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (name) => {
  return (name || "Customer")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
};

export default function CustomersPage() {
  const [businesses, setBusinesses] = useState([]);
  const [businessId, setBusinessId] = useState("");

  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");

  const [loadingBusinesses, setLoadingBusinesses] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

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

  // Load all available orders for the selected business
  useEffect(() => {
    if (!businessId) return;

    let isMounted = true;

    const loadOrders = async () => {
      try {
        setLoadingOrders(true);
        setError("");

        const limit = 100;

        const firstQuery = new URLSearchParams({
          search: "",
          status: "all",
          page: "1",
          limit: String(limit),
        });

        const firstData = await apiRequest(
          `/orders/${businessId}?${firstQuery.toString()}`
        );

        let allOrders = firstData.orders || [];

        const totalPages = firstData.pagination?.totalPages || 1;

        // Retrieve remaining pages so customer totals are accurate
        for (let currentPage = 2; currentPage <= totalPages; currentPage++) {
          const query = new URLSearchParams({
            search: "",
            status: "all",
            page: String(currentPage),
            limit: String(limit),
          });

          const data = await apiRequest(
            `/orders/${businessId}?${query.toString()}`
          );

          allOrders = [...allOrders, ...(data.orders || [])];
        }

        if (isMounted) {
          setOrders(allOrders);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load customers.");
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
  }, [businessId, refreshKey]);

  // Group orders by customer email
  const customers = useMemo(() => {
    const customerMap = new Map();

    orders.forEach((order) => {
      const email = (order.customerEmail || "").trim().toLowerCase();

      if (!email) return;

      if (!customerMap.has(email)) {
        customerMap.set(email, {
          email,
          name: order.customerName || "Customer",
          phone: order.customerPhone || order.phone || "",
          totalOrders: 0,
          totalSpent: 0,
          lastOrderDate: order.createdAt,
        });
      }

      const customer = customerMap.get(email);

      customer.totalOrders += 1;
      customer.totalSpent += Number(order.totalAmount || 0);

      if (
        order.createdAt &&
        (!customer.lastOrderDate ||
          new Date(order.createdAt) > new Date(customer.lastOrderDate))
      ) {
        customer.lastOrderDate = order.createdAt;
      }

      if (!customer.phone) {
        customer.phone = order.customerPhone || order.phone || "";
      }

      if (
        (!customer.name || customer.name === "Customer") &&
        order.customerName
      ) {
        customer.name = order.customerName;
      }
    });

    return Array.from(customerMap.values()).sort(
      (a, b) => b.totalSpent - a.totalSpent
    );
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return customers;

    return customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(term) ||
        customer.email.includes(term) ||
        customer.phone.toLowerCase().includes(term)
    );
  }, [customers, search]);

  const totalRevenue = customers.reduce(
    (total, customer) => total + customer.totalSpent,
    0
  );

  const handleRefresh = () => {
    setRefreshKey((current) => current + 1);
  };

  if (loadingBusinesses) {
    return <p>Loading your businesses...</p>;
  }

  if (businesses.length === 0) {
    return (
      <div className={styles.page}>
        <SectionHeader
          title="Customers"
          description="Understand and manage your customer relationships."
        />

        <GlassCard hover={false}>
          No approved and active business was found.
        </GlassCard>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <SectionHeader
        title="Customers"
        description="View your customers, their order history and spending."
      />

      {businesses.length > 1 && (
        <div className={styles.businessSelector}>
          <label htmlFor="customerBusiness">Business</label>

          <div className={styles.selectWrapper}>
            <select
              id="customerBusiness"
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
            >
              {businesses.map((business) => (
                <option key={business._id} value={business._id}>
                  {business.name}
                </option>
              ))}
            </select>

            <ChevronDown size={17} />
          </div>
        </div>
      )}

      <div className={styles.statsGrid}>
        <GlassCard hover={false} className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.purple}`}>
            <Users size={21} />
          </div>

          <div className={styles.statInfo}>
            <span>Total customers</span>
            <strong>{customers.length}</strong>
            <small>Unique customers</small>
          </div>
        </GlassCard>

        <GlassCard hover={false} className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.orange}`}>
            <ShoppingBag size={21} />
          </div>

          <div className={styles.statInfo}>
            <span>Total orders</span>
            <strong>{orders.length}</strong>
            <small>Across all customers</small>
          </div>
        </GlassCard>

        <GlassCard hover={false} className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.green}`}>
            <Wallet size={21} />
          </div>

          <div className={styles.statInfo}>
            <span>Total order value</span>
            <strong>{formatCurrency(totalRevenue)}</strong>
            <small>Combined customer spending</small>
          </div>
        </GlassCard>
      </div>

      <GlassCard className={styles.panel} hover={false}>
        <div className={styles.panelHeader}>
          <div>
            <h3>Customer directory</h3>
            <p>
              {filteredCustomers.length} customer
              {filteredCustomers.length !== 1 ? "s" : ""} found
            </p>
          </div>

          <button
            type="button"
            className={styles.refreshButton}
            onClick={handleRefresh}
            disabled={loadingOrders}
          >
            <RefreshCw
              size={16}
              className={loadingOrders ? styles.spinning : ""}
            />
            Refresh
          </button>
        </div>

        <div className={styles.searchBox}>
          <Search size={18} />

          <input
            type="search"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && <p className={styles.error}>{error}</p>}

        {loadingOrders ? (
          <div className={styles.emptyState}>
            <RefreshCw size={25} className={styles.spinning} />
            <strong>Loading customers...</strong>
            <span>Gathering customer information from your orders.</span>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className={styles.emptyState}>
            <UserRound size={35} />

            <strong>
              {customers.length === 0
                ? "No customers yet"
                : "No matching customers"}
            </strong>

            <span>
              {customers.length === 0
                ? "Customers will appear here when they place orders."
                : "Try searching with another name, email or phone number."}
            </span>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Total orders</th>
                  <th>Total spending</th>
                  <th>Last order</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.email}>
                    <td>
                      <div className={styles.customerCell}>
                        <div className={styles.avatar}>
                          {getInitials(customer.name)}
                        </div>

                        <div className={styles.customerInfo}>
                          <strong>{customer.name}</strong>
                          <span>{customer.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className={styles.contactCell}>
                        <a href={`mailto:${customer.email}`}>
                          <Mail size={14} />
                          Email
                        </a>

                        {customer.phone ? (
                          <a href={`tel:${customer.phone}`}>
                            <Phone size={14} />
                            {customer.phone}
                          </a>
                        ) : (
                          <span className={styles.muted}>No phone number</span>
                        )}
                      </div>
                    </td>

                    <td>
                      <span className={styles.orderCount}>
                        {customer.totalOrders}
                      </span>
                    </td>

                    <td>
                      <strong className={styles.spending}>
                        {formatCurrency(customer.totalSpent)}
                      </strong>
                    </td>

                    <td>{formatDate(customer.lastOrderDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.panelFooter}>
          <span>
            Customer information is calculated from your business orders.
          </span>
        </div>
      </GlassCard>
    </div>
  );
}
