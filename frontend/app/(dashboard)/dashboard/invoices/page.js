
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Receipt,
  Search,
  RefreshCw,
  Plus,
  Download,
  Eye,
  X,
  FileText,
  CircleDollarSign,
  Clock3,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Trash2,
  LoaderCircle,
  CalendarDays,
} from "lucide-react";
import { apiRequest } from "@/services/api";
import styles from "./invoices.module.css";

const API_BASE_URL = "http://localhost:5000/api/v1";

const money = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusClass = (status, s) => {
  const classes = {
    paid: s.paid,
    unpaid: s.unpaid,
    partially_paid: s.partial,
    overdue: s.overdue,
    cancelled: s.cancelled,
  };

  return classes[status] || s.unpaid;
};

export default function InvoicesPage() {
  const [businesses, setBusinesses] = useState([]);
  const [businessId, setBusinessId] = useState("");
  const [invoices, setInvoices] = useState([]);
  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    billingAddress: "",
    productName: "",
    sku: "",
    quantity: "1",
    unitPrice: "",
    discountAmount: "0",
    taxAmount: "0",
    dueDate: "",
    notes: "",
  });

  const loadBusinesses = useCallback(async () => {
    try {
      const response = await apiRequest("/businesses/my-businesses");
      const list =
        response.businesses ||
        response.data?.businesses ||
        response.data ||
        [];

      const active = Array.isArray(list)
        ? list.filter((business) => business.isActive !== false)
        : [];

      setBusinesses(active);

      if (active.length > 0) {
        setBusinessId((current) => current || active[0]._id);
      }
    } catch (err) {
      setError(err.message || "Unable to load your businesses.");
    }
  }, []);

  const loadInvoices = useCallback(async () => {
    if (!businessId) {
      setInvoices([]);
      setLoading(false);
      return;
    }

    try {
      setError("");

      const params = new URLSearchParams();

      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (sourceFilter !== "all") params.set("source", sourceFilter);

      const query = params.toString();
      const response = await apiRequest(
        `/invoices/${businessId}${query ? `?${query}` : ""}`
      );

      setInvoices(response.invoices || []);
    } catch (err) {
      setError(err.message || "Unable to load invoices.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, search, statusFilter, sourceFilter]);

  const loadOrders = useCallback(async () => {
    if (!businessId) return;

    try {
      const response = await apiRequest(
        `/orders/${businessId}?status=all&page=1&limit=100`
      );

      const list = response.orders || [];
      const invoicedOrderIds = new Set(
        invoices
          .filter((invoice) => invoice.order)
          .map((invoice) =>
            typeof invoice.order === "object"
              ? invoice.order._id
              : invoice.order
          )
      );

      setOrders(
        list.filter(
          (order) =>
            order.status !== "cancelled" &&
            !invoicedOrderIds.has(order._id)
        )
      );
    } catch {
      setOrders([]);
    }
  }, [businessId, invoices]);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  useEffect(() => {
    setLoading(true);

    const timer = setTimeout(() => {
      loadInvoices();
    }, 250);

    return () => clearTimeout(timer);
  }, [loadInvoices]);

  useEffect(() => {
    if (showGenerate) loadOrders();
  }, [showGenerate, loadOrders]);

  const stats = useMemo(() => {
    return invoices.reduce(
      (result, invoice) => {
        result.total += 1;

        if (invoice.status === "paid") {
          result.paid += 1;
          result.paidAmount += Number(invoice.amountPaid || 0);
        }

        if (
          invoice.status === "unpaid" ||
          invoice.status === "overdue" ||
          invoice.status === "partially_paid"
        ) {
          result.outstanding += Number(invoice.balanceDue || 0);
        }

        if (invoice.status === "overdue") result.overdue += 1;

        result.revenue += Number(invoice.totalAmount || 0);

        return result;
      },
      {
        total: 0,
        paid: 0,
        overdue: 0,
        revenue: 0,
        paidAmount: 0,
        outstanding: 0,
      }
    );
  }, [invoices]);

  const refresh = () => {
    setRefreshing(true);
    loadInvoices();
  };

  const openInvoice = async (invoice) => {
    try {
      const response = await apiRequest(
        `/invoices/${businessId}/${invoice._id}`
      );

      setSelectedInvoice(response.invoice || invoice);
    } catch (err) {
      setError(err.message || "Unable to open invoice.");
    }
  };

  const downloadPDF = async (invoice) => {
    try {
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/invoices/${businessId}/${invoice._id}/pdf`,
        {
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
        }
      );

      if (!response.ok) {
        let data = {};
        try {
          data = await response.json();
        } catch {}
        throw new Error(data.message || "PDF download failed.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${invoice.invoiceNumber}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Unable to download invoice.");
    }
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setForm({
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      billingAddress: "",
      productName: "",
      sku: "",
      quantity: "1",
      unitPrice: "",
      discountAmount: "0",
      taxAmount: "0",
      dueDate: "",
      notes: "",
    });
  };

  const createInvoice = async (event) => {
    event.preventDefault();

    if (!form.customerName.trim() || !form.productName.trim()) {
      setError("Customer name and item name are required.");
      return;
    }

    const quantity = Number(form.quantity);
    const unitPrice = Number(form.unitPrice);

    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(unitPrice) ||
      quantity <= 0 ||
      unitPrice < 0
    ) {
      setError("Enter a valid quantity and unit price.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        billingAddress: form.billingAddress.trim(),
        items: [
          {
            productName: form.productName.trim(),
            sku: form.sku.trim(),
            quantity,
            unitPrice,
            itemType: "product",
          },
        ],
        discountAmount: Number(form.discountAmount || 0),
        taxAmount: Number(form.taxAmount || 0),
        dueDate: form.dueDate || null,
        notes: form.notes.trim(),
      };

      const response = await apiRequest(
        `/invoices/${businessId}/manual`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );

      setMessage(response.message || "Invoice created successfully.");
      setShowCreate(false);
      resetForm();
      await loadInvoices();
    } catch (err) {
      setError(err.message || "Unable to create invoice.");
    } finally {
      setSaving(false);
    }
  };

  const generateFromOrder = async (event) => {
    event.preventDefault();

    if (!selectedOrder) {
      setError("Please select an order.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await apiRequest(
        `/invoices/${businessId}/orders/${selectedOrder}/generate-invoice`,
        { method: "POST" }
      );

      setMessage(response.message || "Invoice generated successfully.");
      setShowGenerate(false);
      setSelectedOrder("");
      await loadInvoices();
    } catch (err) {
      setError(err.message || "Unable to generate invoice.");
    } finally {
      setSaving(false);
    }
  };

  const closeMessages = () => {
    setMessage("");
    setError("");
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.eyebrow}>BILLING & FINANCE</div>
          <h1>Invoices</h1>
          <p>Create, manage and track your business invoices.</p>
        </div>

        <div className={styles.headerActions}>
          {businesses.length > 1 && (
            <select
              className={styles.businessSelect}
              value={businessId}
              onChange={(event) => setBusinessId(event.target.value)}
            >
              {businesses.map((business) => (
                <option key={business._id} value={business._id}>
                  {business.name}
                </option>
              ))}
            </select>
          )}

          <button
            className={styles.secondaryButton}
            onClick={() => setShowGenerate(true)}
            disabled={!businessId}
          >
            <ShoppingBag size={16} />
            From Order
          </button>

          <button
            className={styles.primaryButton}
            onClick={() => {
              closeMessages();
              setShowCreate(true);
            }}
            disabled={!businessId}
          >
            <Plus size={17} />
            Create Invoice
          </button>
        </div>
      </div>

      {message && (
        <div className={styles.successMessage}>
          <CheckCircle2 size={17} />
          {message}
          <button onClick={closeMessages}><X size={16} /></button>
        </div>
      )}

      {error && (
        <div className={styles.errorMessage}>
          <AlertCircle size={17} />
          {error}
          <button onClick={closeMessages}><X size={16} /></button>
        </div>
      )}

      {!loading && businesses.length === 0 ? (
        <div className={styles.emptyBusiness}>
          <Receipt size={35} />
          <h2>No business found</h2>
          <p>Create or activate a business before managing invoices.</p>
        </div>
      ) : (
        <>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.purple}`}>
                <FileText size={20} />
              </div>
              <div>
                <span>Total Invoices</span>
                <strong>{stats.total}</strong>
                <small>All recorded invoices</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.green}`}>
                <CircleDollarSign size={20} />
              </div>
              <div>
                <span>Paid Amount</span>
                <strong>{money(stats.paidAmount)}</strong>
                <small>{stats.paid} paid invoices</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orange}`}>
                <Clock3 size={20} />
              </div>
              <div>
                <span>Outstanding</span>
                <strong>{money(stats.outstanding)}</strong>
                <small>Remaining balance due</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.pink}`}>
                <AlertCircle size={20} />
              </div>
              <div>
                <span>Overdue Invoices</span>
                <strong>{stats.overdue}</strong>
                <small>Require attention</small>
              </div>
            </div>
          </div>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Invoice Directory</h2>
                <p>Review and manage your billing records.</p>
              </div>

              <button
                className={styles.refreshButton}
                onClick={refresh}
                title="Refresh invoices"
                disabled={refreshing}
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? styles.spinning : ""}
                />
              </button>
            </div>

            <div className={styles.filters}>
              <div className={styles.searchBox}>
                <Search size={16} />
                <input
                  placeholder="Search invoice, customer or order..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                {search && (
                  <button onClick={() => setSearch("")}>
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className={styles.filterSelect}>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="partially_paid">Partially paid</option>
                  <option value="overdue">Overdue</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className={styles.filterSelect}>
                <select
                  value={sourceFilter}
                  onChange={(event) => setSourceFilter(event.target.value)}
                >
                  <option value="all">All sources</option>
                  <option value="order">Order invoices</option>
                  <option value="manual">Manual invoices</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className={styles.loadingState}>
                <LoaderCircle size={27} className={styles.spinning} />
                <p>Loading invoices...</p>
              </div>
            ) : invoices.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <Receipt size={27} />
                </div>
                <h3>No invoices found</h3>
                <p>
                  {search || statusFilter !== "all" || sourceFilter !== "all"
                    ? "Try changing your search or filters."
                    : "Create a manual invoice or generate one from an order."}
                </p>
                <button
                  className={styles.primaryButton}
                  onClick={() => setShowCreate(true)}
                >
                  <Plus size={15} />
                  Create Invoice
                </button>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>INVOICE</th>
                      <th>CUSTOMER</th>
                      <th>SOURCE</th>
                      <th>DATE</th>
                      <th>DUE DATE</th>
                      <th>AMOUNT</th>
                      <th>BALANCE</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {invoices.map((invoice) => (
                      <tr key={invoice._id}>
                        <td>
                          <div className={styles.invoiceInfo}>
                            <div className={styles.invoiceIcon}>
                              <Receipt size={17} />
                            </div>
                            <div>
                              <strong>{invoice.invoiceNumber}</strong>
                              <span>
                                {invoice.orderNumber || "No order linked"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className={styles.customerInfo}>
                            <strong>{invoice.customerName}</strong>
                            <span>{invoice.customerEmail || "No email"}</span>
                          </div>
                        </td>

                        <td>
                          <span className={styles.sourceTag}>
                            {invoice.source === "order" ? "Order" : "Manual"}
                          </span>
                        </td>

                        <td>{formatDate(invoice.invoiceDate || invoice.createdAt)}</td>
                        <td>{formatDate(invoice.dueDate)}</td>
                        <td className={styles.amount}>
                          {money(invoice.totalAmount)}
                        </td>
                        <td className={styles.balance}>
                          {money(invoice.balanceDue)}
                        </td>

                        <td>
                          <span
                            className={`${styles.statusTag} ${statusClass(
                              invoice.status,
                              styles
                            )}`}
                          >
                            {String(invoice.status || "unpaid").replace(
                              "_",
                              " "
                            )}
                          </span>
                        </td>

                        <td>
                          <div className={styles.actionButtons}>
                            <button
                              className={styles.viewAction}
                              title="View invoice"
                              onClick={() => openInvoice(invoice)}
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              className={styles.downloadAction}
                              title="Download PDF"
                              onClick={() => downloadPDF(invoice)}
                            >
                              <Download size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && invoices.length > 0 && (
              <div className={styles.tableFooter}>
                Showing {invoices.length} invoice
                {invoices.length !== 1 ? "s" : ""}
              </div>
            )}
          </section>
        </>
      )}

      {showCreate && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowCreate(false);
            }
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <span>NEW BILLING RECORD</span>
                <h2>Create Manual Invoice</h2>
              </div>
              <button
                onClick={() => setShowCreate(false)}
                disabled={saving}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={createInvoice}>
              <div className={styles.formSectionTitle}>Customer details</div>

              <div className={styles.formGrid}>
                <label>
                  Customer name *
                  <input
                    required
                    value={form.customerName}
                    onChange={(e) => updateForm("customerName", e.target.value)}
                    placeholder="Enter customer name"
                  />
                </label>

                <label>
                  Email
                  <input
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => updateForm("customerEmail", e.target.value)}
                    placeholder="customer@email.com"
                  />
                </label>

                <label>
                  Phone
                  <input
                    value={form.customerPhone}
                    onChange={(e) => updateForm("customerPhone", e.target.value)}
                    placeholder="Phone number"
                  />
                </label>

                <label>
                  Due date
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => updateForm("dueDate", e.target.value)}
                  />
                </label>

                <label className={styles.fullWidth}>
                  Billing address
                  <textarea
                    rows="2"
                    value={form.billingAddress}
                    onChange={(e) => updateForm("billingAddress", e.target.value)}
                    placeholder="Customer billing address"
                  />
                </label>
              </div>

              <div className={styles.formSectionTitle}>Invoice item</div>

              <div className={styles.formGrid}>
                <label className={styles.fullWidth}>
                  Item name *
                  <input
                    required
                    value={form.productName}
                    onChange={(e) => updateForm("productName", e.target.value)}
                    placeholder="Product or service name"
                  />
                </label>

                <label>
                  SKU
                  <input
                    value={form.sku}
                    onChange={(e) => updateForm("sku", e.target.value)}
                    placeholder="Optional SKU"
                  />
                </label>

                <label>
                  Quantity *
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.quantity}
                    onChange={(e) => updateForm("quantity", e.target.value)}
                  />
                </label>

                <label>
                  Unit price (Rs.) *
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.unitPrice}
                    onChange={(e) => updateForm("unitPrice", e.target.value)}
                    placeholder="0.00"
                  />
                </label>

                <label>
                  Discount (Rs.)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.discountAmount}
                    onChange={(e) => updateForm("discountAmount", e.target.value)}
                  />
                </label>

                <label>
                  Tax (Rs.)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.taxAmount}
                    onChange={(e) => updateForm("taxAmount", e.target.value)}
                  />
                </label>

                <label className={styles.fullWidth}>
                  Notes
                  <textarea
                    rows="2"
                    value={form.notes}
                    onChange={(e) => updateForm("notes", e.target.value)}
                    placeholder="Additional invoice notes..."
                  />
                </label>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => setShowCreate(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving}
                >
                  {saving ? (
                    <LoaderCircle size={15} className={styles.spinning} />
                  ) : (
                    <Plus size={15} />
                  )}
                  {saving ? "Creating..." : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showGenerate && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <span>ORDER BILLING</span>
                <h2>Generate Invoice</h2>
              </div>
              <button onClick={() => setShowGenerate(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={generateFromOrder}>
              <p className={styles.modalDescription}>
                Select an existing order to create its invoice. Cancelled
                orders and orders that already have invoices are excluded.
              </p>

              <label className={styles.orderLabel}>
                Select order
                <select
                  value={selectedOrder}
                  onChange={(e) => setSelectedOrder(e.target.value)}
                  required
                >
                  <option value="">Choose an order</option>
                  {orders.map((order) => (
                    <option key={order._id} value={order._id}>
                      {order.orderNumber} — {order.customerName} —{" "}
                      {money(order.totalAmount)}
                    </option>
                  ))}
                </select>
              </label>

              {orders.length === 0 && (
                <p className={styles.noOrders}>
                  No eligible orders found. All available orders may already
                  have invoices.
                </p>
              )}

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => setShowGenerate(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving || !selectedOrder}
                >
                  {saving ? "Generating..." : "Generate Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedInvoice && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedInvoice(null);
            }
          }}
        >
          <div className={styles.detailModal}>
            <div className={styles.modalHeader}>
              <div>
                <span>INVOICE DETAILS</span>
                <h2>{selectedInvoice.invoiceNumber}</h2>
              </div>
              <button onClick={() => setSelectedInvoice(null)}>
                <X size={18} />
              </button>
            </div>

            <div className={styles.detailTop}>
              <div>
                <span>Invoice date</span>
                <strong>
                  {formatDate(
                    selectedInvoice.invoiceDate || selectedInvoice.createdAt
                  )}
                </strong>
              </div>
              <div>
                <span>Due date</span>
                <strong>{formatDate(selectedInvoice.dueDate)}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong
                  className={`${styles.statusTag} ${statusClass(
                    selectedInvoice.status,
                    styles
                  )}`}
                >
                  {String(selectedInvoice.status).replace("_", " ")}
                </strong>
              </div>
            </div>

            <div className={styles.customerBox}>
              <span>BILL TO</span>
              <strong>{selectedInvoice.customerName}</strong>
              <p>{selectedInvoice.customerEmail || "No email provided"}</p>
              <p>{selectedInvoice.customerPhone || "No phone provided"}</p>
              {selectedInvoice.billingAddress && (
                <p>{selectedInvoice.billingAddress}</p>
              )}
            </div>

            <div className={styles.detailItems}>
              <h3>Invoice items</h3>
              {(selectedInvoice.items || []).map((item, index) => (
                <div className={styles.detailItem} key={index}>
                  <div>
                    <strong>{item.productName}</strong>
                    <span>
                      {item.quantity} × {money(item.unitPrice)}
                    </span>
                  </div>
                  <strong>{money(item.subtotal)}</strong>
                </div>
              ))}
            </div>

            <div className={styles.summary}>
              <div><span>Subtotal</span><strong>{money(selectedInvoice.subtotal)}</strong></div>
              <div><span>Discount</span><strong>{money(selectedInvoice.discountAmount)}</strong></div>
              <div><span>Tax</span><strong>{money(selectedInvoice.taxAmount)}</strong></div>
              <div><span>Delivery fee</span><strong>{money(selectedInvoice.deliveryFee)}</strong></div>
              <div className={styles.grandTotal}>
                <span>Grand total</span>
                <strong>{money(selectedInvoice.totalAmount)}</strong>
              </div>
              <div><span>Amount paid</span><strong>{money(selectedInvoice.amountPaid)}</strong></div>
              <div className={styles.balanceDue}>
                <span>Balance due</span>
                <strong>{money(selectedInvoice.balanceDue)}</strong>
              </div>
            </div>

            {selectedInvoice.notes && (
              <div className={styles.notesBox}>
                <strong>Notes</strong>
                <p>{selectedInvoice.notes}</p>
              </div>
            )}

            <div className={styles.modalFooter}>
              <button
                className={styles.cancelButton}
                onClick={() => setSelectedInvoice(null)}
              >
                Close
              </button>
              <button
                className={styles.primaryButton}
                onClick={() => downloadPDF(selectedInvoice)}
              >
                <Download size={15} />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
