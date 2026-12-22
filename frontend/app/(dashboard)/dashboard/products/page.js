
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Search,
  Package,
  Pencil,
  Trash2,
  Upload,
  X,
  AlertTriangle,
  Image as ImageIcon,
  RefreshCw,
  Filter,
  Boxes,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { apiRequest } from "@/services/api";
import styles from "./products.module.css";

const API_BASE_URL = "http://localhost:5000/api/v1";

const emptyForm = {
  name: "",
  sku: "",
  category: "",
  description: "",
  price: "",
  costPrice: "",
  stock: "0",
  lowStockThreshold: "5",
  unit: "piece",
};

function getImageUrl(product) {
  const images = product?.imageUrls;

  if (typeof images === "string") return images;

  if (Array.isArray(images)) {
    const first = images[0];
    return typeof first === "string" ? first : first?.url || "";
  }

  if (images && typeof images === "object") {
    return images.url || images.secure_url || images.original || "";
  }

  return product?.image?.url || "";
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export default function ProductsPage() {
  const [businesses, setBusinesses] = useState([]);
  const [businessId, setBusinessId] = useState("");
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [imageProduct, setImageProduct] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [deletingId, setDeletingId] = useState("");
  const fileInputRef = useRef(null);

  // Load approved and active businesses
  useEffect(() => {
    let cancelled = false;

    apiRequest("/businesses/my-businesses")
      .then((response) => {
        if (cancelled) return;

        const list = response.businesses || [];

        const approved = list.filter(
          (business) =>
            business.status === "approved" && business.isActive === true
        );

        setBusinesses(approved);

        setBusinessId((current) => {
          if (
            current &&
            approved.some((business) => business._id === current)
          ) {
            return current;
          }

          return approved[0]?._id || "";
        });

        if (approved.length === 0) {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (cancelled) return;

        setError(err.message || "Unable to load your businesses.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load products whenever the selected business changes
  useEffect(() => {
    if (!businessId) return;

    let cancelled = false;

    apiRequest(`/products/${businessId}`)
      .then((response) => {
        if (cancelled) return;

        setProducts(response.products || []);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;

        setError(err.message || "Unable to load products.");
      })
      .finally(() => {
        if (cancelled) return;

        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [businessId]);

  // Automatically dismiss success messages
  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => setNotice(""), 3500);

    return () => clearTimeout(timer);
  }, [notice]);

  // Reload products manually or after an action
  const loadProducts = useCallback(async (id, showLoader = true) => {
    if (!id) {
      setProducts([]);
      setLoading(false);
      return;
    }

    if (showLoader) setLoading(true);

    setError("");

    try {
      const response = await apiRequest(`/products/${id}`);
      setProducts(response.products || []);
    } catch (err) {
      setError(err.message || "Unable to load products.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Get available categories
  const categories = useMemo(() => {
    return [
      ...new Set(products.map((product) => product.category).filter(Boolean)),
    ].sort();
  }, [products]);

  // Search and filter products
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const term = search.trim().toLowerCase();

      const matchesSearch =
        !term ||
        product.name?.toLowerCase().includes(term) ||
        product.sku?.toLowerCase().includes(term);

      const matchesCategory =
        categoryFilter === "all" || product.category === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && product.isActive !== false) ||
        (statusFilter === "inactive" && product.isActive === false);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  // Calculate inventory statistics
  const stats = useMemo(() => {
    return {
      total: products.length,

      active: products.filter((product) => product.isActive !== false).length,

      lowStock: products.filter(
        (product) =>
          product.isActive !== false &&
          Number(product.stock) <= Number(product.lowStockThreshold ?? 5)
      ).length,

      inventory: products.reduce(
        (sum, product) => sum + (Number(product.stock) || 0),
        0
      ),
    };
  }, [products]);

  // Open add product modal
  function openAddModal() {
    setEditingProduct(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  // Open edit product modal
  function openEditModal(product) {
    setEditingProduct(product);

    setForm({
      name: product.name || "",
      sku: product.sku || "",
      category: product.category || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      costPrice: String(product.costPrice ?? ""),
      stock: String(product.stock ?? 0),
      lowStockThreshold: String(product.lowStockThreshold ?? 5),
      unit: product.unit || "piece",
    });

    setModalOpen(true);
  }

  // Update form fields
  function updateForm(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // Add or update product
  async function handleSaveProduct(event) {
    event.preventDefault();

    if (!businessId) return;

    if (
      !form.name.trim() ||
      !form.sku.trim() ||
      !form.category.trim() ||
      form.price === ""
    ) {
      setError("Please complete all required product fields.");
      return;
    }

    const price = Number(form.price);
    const costPrice = Number(form.costPrice || 0);
    const stock = Number(form.stock);
    const lowStockThreshold = Number(form.lowStockThreshold);

    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(costPrice) ||
      costPrice < 0 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      !Number.isInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      setError(
        "Enter valid non-negative prices and whole-number stock values."
      );
      return;
    }

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      category: form.category.trim(),
      description: form.description.trim(),
      price,
      costPrice,
      stock,
      lowStockThreshold,
      unit: form.unit.trim() || "piece",
    };

    setSaving(true);
    setError("");

    try {
      if (editingProduct) {
        await apiRequest(
          `/products/${businessId}/${editingProduct._id}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );

        setNotice("Product updated successfully.");
      } else {
        await apiRequest(`/products/${businessId}`, {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setNotice("Product added successfully.");
      }

      setModalOpen(false);
      setForm(emptyForm);
      setEditingProduct(null);

      await loadProducts(businessId, false);
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  // Delete product
  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Permanently delete "${product.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(product._id);
    setError("");

    try {
      await apiRequest(`/products/${businessId}/${product._id}`, {
        method: "DELETE",
      });

      setProducts((current) =>
        current.filter((item) => item._id !== product._id)
      );

      setNotice("Product deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete product.");
    } finally {
      setDeletingId("");
    }
  }

  // Open image picker
  function openImagePicker(product) {
    setImageProduct(product);
    setSelectedImage(null);
    setImagePreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  // Validate selected image
  function handleImageSelection(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  }

  // Upload product image
  async function uploadImage() {
    if (!selectedImage || !imageProduct || !businessId) return;

    setUploadingImage(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      const formData = new FormData();
      formData.append("image", selectedImage);

      const response = await fetch(
        `${API_BASE_URL}/products/${businessId}/${imageProduct._id}/image`,
        {
          method: "POST",
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Image upload failed.");
      }

      closeImageModal();

      setNotice("Product image uploaded successfully.");

      await loadProducts(businessId, false);
    } catch (err) {
      setError(err.message || "Unable to upload image.");
    } finally {
      setUploadingImage(false);
    }
  }

  // Close image modal and release preview URL
  function closeImageModal() {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageProduct(null);
    setSelectedImage(null);
    setImagePreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // Refresh products
  async function refreshProducts() {
    setRefreshing(true);
    await loadProducts(businessId, false);
  }

  return (
    <div className={styles.page}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleImageSelection}
      />

      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.eyebrow}>INVENTORY MANAGEMENT</div>
          <h1>Products</h1>
          <p>Manage your products, pricing, and stock in one place.</p>
        </div>

        <div className={styles.headerActions}>
          {businesses.length > 1 && (
            <select
              className={styles.businessSelect}
              value={businessId}
              onChange={(event) => {
                setLoading(true);
                setBusinessId(event.target.value);
              }}
            >
              {businesses.map((business) => (
                <option key={business._id} value={business._id}>
                  {business.businessName || business.name}
                </option>
              ))}
            </select>
          )}

          <button
            className={styles.primaryButton}
            onClick={openAddModal}
            disabled={!businessId}
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>
      </div>

      {/* Success Message */}
      {notice && (
        <div className={styles.successMessage}>
          <CheckCircle2 size={17} />
          {notice}

          <button onClick={() => setNotice("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className={styles.errorMessage}>
          <AlertTriangle size={17} />
          <span>{error}</span>

          <button onClick={() => setError("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {/* No Business */}
      {!loading && businesses.length === 0 && (
        <div className={styles.emptyBusiness}>
          <Package size={35} />
          <h2>No active business found</h2>
          <p>
            You need an approved and active business to manage products.
          </p>
        </div>
      )}

      {businessId && (
        <>
          {/* Inventory Statistics */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.purple}`}>
                <Package size={20} />
              </div>

              <div>
                <span>Total Products</span>
                <strong>{stats.total}</strong>
                <small>Products in your inventory</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.green}`}>
                <CheckCircle2 size={20} />
              </div>

              <div>
                <span>Active Products</span>
                <strong>{stats.active}</strong>
                <small>Currently available</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orange}`}>
                <AlertTriangle size={20} />
              </div>

              <div>
                <span>Low Stock</span>
                <strong>{stats.lowStock}</strong>
                <small>At or below stock threshold</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.pink}`}>
                <Boxes size={20} />
              </div>

              <div>
                <span>Total Units</span>
                <strong>{stats.inventory.toLocaleString()}</strong>
                <small>Units currently in stock</small>
              </div>
            </div>
          </div>

          {/* Products Table */}
          <section className={styles.productsPanel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>All Products</h2>
                <p>{filteredProducts.length} products displayed</p>
              </div>

              <button
                className={styles.refreshButton}
                onClick={refreshProducts}
                disabled={refreshing}
                title="Refresh products"
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? styles.spinning : ""}
                />
              </button>
            </div>

            {/* Search and Filters */}
            <div className={styles.filters}>
              <div className={styles.searchBox}>
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search by product name or SKU..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />

                {search && (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className={styles.filterSelect}>
                <Filter size={16} />

                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="all">All categories</option>

                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <select
                className={styles.statusSelect}
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {/* Loading */}
            {loading ? (
              <div className={styles.loadingState}>
                <RefreshCw size={25} className={styles.spinning} />
                <p>Loading your products...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              /* Empty State */
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <Package size={30} />
                </div>

                <h3>
                  {products.length === 0
                    ? "No products yet"
                    : "No matching products"}
                </h3>

                <p>
                  {products.length === 0
                    ? "Add your first product to start managing your inventory."
                    : "Try changing your search or filters."}
                </p>

                {products.length === 0 && (
                  <button
                    className={styles.primaryButton}
                    onClick={openAddModal}
                  >
                    <Plus size={17} />
                    Add your first product
                  </button>
                )}
              </div>
            ) : (
              /* Products List */
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>SKU</th>
                      <th>CATEGORY</th>
                      <th>PRICE</th>
                      <th>STOCK</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map((product) => {
                      const lowStock =
                        Number(product.stock) <=
                        Number(product.lowStockThreshold ?? 5);

                      const imageUrl = getImageUrl(product);

                      return (
                        <tr key={product._id}>
                          <td>
                            <div className={styles.productInfo}>
                              <div className={styles.productImage}>
                                {imageUrl ? (
                                  <img
                                    src={imageUrl}
                                    alt={product.name}
                                  />
                                ) : (
                                  <ImageIcon size={21} />
                                )}
                              </div>

                              <div>
                                <strong>{product.name}</strong>
                                <span>{product.unit || "piece"}</span>
                              </div>
                            </div>
                          </td>

                          <td className={styles.sku}>{product.sku}</td>

                          <td>
                            <span className={styles.categoryTag}>
                              {product.category}
                            </span>
                          </td>

                          <td className={styles.price}>
                            {formatPrice(product.price)}
                          </td>

                          <td>
                            <div className={styles.stockInfo}>
                              <strong>{product.stock ?? 0}</strong>

                              {lowStock && product.isActive !== false && (
                                <span className={styles.lowStockTag}>
                                  <AlertTriangle size={12} />
                                  Low stock
                                </span>
                              )}
                            </div>
                          </td>

                          <td>
                            {product.isActive === false ? (
                              <span className={styles.inactiveStatus}>
                                <XCircle size={13} />
                                Inactive
                              </span>
                            ) : (
                              <span className={styles.activeStatus}>
                                <CheckCircle2 size={13} />
                                Active
                              </span>
                            )}
                          </td>

                          <td>
                            <div className={styles.actionButtons}>
                              <button
                                onClick={() => openImagePicker(product)}
                                title="Upload product image"
                                className={styles.imageAction}
                              >
                                <Upload size={16} />
                              </button>

                              <button
                                onClick={() => openEditModal(product)}
                                title="Edit product"
                                className={styles.editAction}
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                onClick={() => handleDelete(product)}
                                title="Delete product"
                                className={styles.deleteAction}
                                disabled={deletingId === product._id}
                              >
                                {deletingId === product._id ? (
                                  <RefreshCw
                                    size={16}
                                    className={styles.spinning}
                                  />
                                ) : (
                                  <Trash2 size={16} />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <span>
                  {editingProduct ? "UPDATE INVENTORY" : "NEW INVENTORY ITEM"}
                </span>

                <h2>{editingProduct ? "Edit Product" : "Add Product"}</h2>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className={styles.formGrid}>
                <label className={styles.fullWidth}>
                  Product Name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={updateForm}
                    placeholder="e.g. Premium Coffee"
                    required
                  />
                </label>

                <label>
                  SKU *
                  <input
                    name="sku"
                    value={form.sku}
                    onChange={updateForm}
                    placeholder="e.g. COF-001"
                    required
                  />
                </label>

                <label>
                  Category *
                  <input
                    name="category"
                    value={form.category}
                    onChange={updateForm}
                    placeholder="e.g. Beverages"
                    required
                  />
                </label>

                <label>
                  Selling Price (PKR) *
                  <input
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={updateForm}
                    placeholder="0"
                    required
                  />
                </label>

                <label>
                  Cost Price (PKR)
                  <input
                    name="costPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.costPrice}
                    onChange={updateForm}
                    placeholder="0"
                  />
                </label>

                <label>
                  Stock Quantity
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={updateForm}
                    required
                  />
                </label>

                <label>
                  Low Stock Alert At
                  <input
                    name="lowStockThreshold"
                    type="number"
                    min="0"
                    step="1"
                    value={form.lowStockThreshold}
                    onChange={updateForm}
                    required
                  />
                </label>

                <label>
                  Unit
                  <input
                    name="unit"
                    value={form.unit}
                    onChange={updateForm}
                    placeholder="piece, kg, box..."
                  />
                </label>

                <label className={styles.fullWidth}>
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateForm}
                    placeholder="Add product details..."
                    rows={3}
                  />
                </label>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Image Upload Modal */}
      {imageProduct && (
        <div className={styles.modalOverlay}>
          <div className={styles.imageModal}>
            <div className={styles.modalHeader}>
              <div>
                <span>PRODUCT PHOTOGRAPHY</span>
                <h2>Upload Product Image</h2>
              </div>

              <button
                onClick={closeImageModal}
                disabled={uploadingImage}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <p className={styles.imageProductName}>{imageProduct.name}</p>

            <button
              type="button"
              className={styles.imageDropzone}
              onClick={() => fileInputRef.current?.click()}
            >
              {imagePreview ? (
                <img src={imagePreview} alt="Selected product preview" />
              ) : (
                <>
                  <Upload size={27} />
                  <strong>Choose an image</strong>
                  <span>PNG, JPG or WEBP · Maximum 5 MB</span>
                </>
              )}
            </button>

            <div className={styles.modalFooter}>
              <button
                className={styles.cancelButton}
                onClick={closeImageModal}
                disabled={uploadingImage}
              >
                Cancel
              </button>

              <button
                className={styles.primaryButton}
                onClick={uploadImage}
                disabled={!selectedImage || uploadingImage}
              >
                {uploadingImage ? "Uploading..." : "Upload Image"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
