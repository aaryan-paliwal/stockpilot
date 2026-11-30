import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { productAPI, categoryAPI, supplierAPI } from '../services/api';
import ReorderModal from '../components/orders/ReorderModal';

function ProductsPage() {
  const [dbProducts, setDbProducts] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All categories');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // Modal/Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [reorderProduct, setReorderProduct] = useState(null);
  const [isReorderOpen, setIsReorderOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    uom: 'PCS',
    costPrice: 0.0,
    sellingPrice: 0.0,
    supplierId: '',
    qty: 0,
    reorder: 0,
    description: '',
  });

  const normalizeStatus = (status) => String(status || '').trim().toUpperCase().replace(/\s+/g, '_');

  const getStatusLabel = (status) => {
    switch (normalizeStatus(status)) {
      case 'IN_STOCK':
        return 'In stock';
      case 'LOW_STOCK':
        return 'Low stock';
      case 'CRITICAL':
        return 'Critical';
      case 'OUT_OF_STOCK':
        return 'Out of stock';
      default:
        return status || 'Normal';
    }
  };

  const getStatusClass = (status) => {
    switch (normalizeStatus(status)) {
      case 'IN_STOCK':
        return 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30';
      case 'LOW_STOCK':
        return 'bg-amber-500/10 text-amber-500 border border-amber-500/30';
      case 'CRITICAL':
        return 'bg-rose-500/10 text-rose-500 border border-rose-500/30';
      case 'OUT_OF_STOCK':
        return 'bg-rose-600/20 text-rose-500 border border-rose-600/40 font-black';
      default:
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/30';
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await productAPI.getAll({
        page: currentPage - 1,
        size: pageSize,
        search: searchTerm,
        category: selectedCategory === 'All categories' ? '' : selectedCategory,
      });

      const list = res.data?.content || res.data || [];
      setDbProducts(list);
      setTotalItems(res.data?.totalElements || list.length);
    } catch (err) {
      setError(err.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchProducts();
    }, 250);
    return () => clearTimeout(delayDebounce);
  }, [searchTerm, selectedCategory, currentPage, pageSize]);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [catRes, supRes] = await Promise.allSettled([
          categoryAPI.getAll({ page: 0, size: 100 }),
          supplierAPI.getAll({ page: 0, size: 100 }),
        ]);
        if (catRes.status === 'fulfilled') {
          setCategoriesList(catRes.value?.data?.content || catRes.value?.data || []);
        }
        if (supRes.status === 'fulfilled') {
          setSuppliersList(supRes.value?.data?.content || supRes.value?.data || []);
        }
      } catch (err) {
        console.error('Failed to load categories/suppliers metadata', err);
      }
    };
    fetchMetadata();
  }, []);

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      sku: 'SKU-' + Math.floor(100000 + Math.random() * 900000),
      category: categoriesList[0]?.name || 'Electronics',
      uom: 'PCS',
      costPrice: 15.0,
      sellingPrice: 29.99,
      supplierId: suppliersList[0]?.id || '',
      qty: 25,
      reorder: 10,
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku || '',
      category: product.category,
      uom: product.uom || 'PCS',
      costPrice: Number(product.costPrice || 0),
      sellingPrice: Number(product.sellingPrice || 0),
      supplierId: product.supplierId || '',
      qty: product.qty,
      reorder: product.reorder,
      description: product.description || '',
    });
    setIsModalOpen(true);
  };

  const handleOpenReorder = (product) => {
    setReorderProduct(product);
    setIsReorderOpen(true);
  };

  const handleReorderSuccess = (details) => {
    setSuccessToast(`Purchase Order issued: +${details.qty} units for "${details.productName}". Inventory ledger updated.`);
    fetchProducts();
    setTimeout(() => setSuccessToast(''), 5000);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete product "${name}"?`)) {
      try {
        await productAPI.delete(id);
        fetchProducts();
      } catch (err) {
        alert(err.message || 'Failed to delete product');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        sku: formData.sku,
        category: formData.category,
        uom: formData.uom,
        costPrice: Number(formData.costPrice),
        sellingPrice: Number(formData.sellingPrice),
        supplierId: formData.supplierId ? Number(formData.supplierId) : null,
        qty: Number(formData.qty),
        reorder: Number(formData.reorder),
        description: formData.description,
      };

      if (editingProduct) {
        await productAPI.update(editingProduct.id, payload);
      } else {
        await productAPI.create(payload);
      }
      setIsModalOpen(false);
      fetchProducts();
    } catch (err) {
      alert(err.message || 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return (
    <MainLayout title="Product Management">
      <div className="p-6 relative z-10 space-y-6">
        
        {/* Success Alert */}
        {successToast && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-semibold flex items-center gap-2">
            <span>✓</span>
            <span>{successToast}</span>
          </div>
        )}

        {/* Controls Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-[#FAF7F2] dark:bg-[#0b1224]/85 border border-[#B89A5A]/30 dark:border-[#1e293b]/70 p-4 rounded-2xl shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3 flex-1 max-w-2xl">
            {/* Search Input */}
            <div className="relative flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search products by title or SKU..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900/60 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-[#0E1D61] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#B89A5A] transition-colors"
              />
              <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            
            {/* Category Select */}
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="px-4 py-2.5 bg-white dark:bg-slate-900/60 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-[#0E1D61] dark:text-slate-300 focus:outline-none focus:border-[#B89A5A] cursor-pointer"
            >
              <option>All categories</option>
              {categoriesList.map((cat) => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center gap-2 bg-[#0E1D61] hover:bg-[#152a8a] text-[#E8E0D2] border border-[#B89A5A] px-5 py-2.5 rounded-xl text-xs font-bold leading-tight transition-all cursor-pointer shadow-lg shadow-[#0E1D61]/10"
          >
            <span>+ Add Product</span>
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}

        {/* Table Card */}
        <div className="bg-[#FAF7F2] dark:bg-[#0b1224]/85 border-2 border-[#B89A5A]/30 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="text-center text-slate-500 py-12 font-semibold font-mono text-xs">
              Loading inventory product master...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono border-collapse">
                <thead className="bg-[#E8E0D2]/50 dark:bg-slate-800/60 text-[#0E1D61] dark:text-slate-300 border-b border-[#B89A5A]/20">
                  <tr>
                    <th className="p-3.5 uppercase font-bold tracking-wider">SKU</th>
                    <th className="p-3.5 uppercase font-bold tracking-wider">Product Name</th>
                    <th className="p-3.5 uppercase font-bold tracking-wider">Category</th>
                    <th className="p-3.5 uppercase font-bold tracking-wider text-right">Unit Cost</th>
                    <th className="p-3.5 uppercase font-bold tracking-wider text-right">Selling Price</th>
                    <th className="p-3.5 uppercase font-bold tracking-wider text-right">On Hand</th>
                    <th className="p-3.5 uppercase font-bold tracking-wider text-center">Status</th>
                    <th className="p-3.5 uppercase font-bold tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
                  {dbProducts.length > 0 ? (
                    dbProducts.map((product) => {
                      const cost = Number(product.costPrice || 0);
                      const price = Number(product.sellingPrice || 0);
                      const margin = price > 0 ? (((price - cost) / price) * 100).toFixed(0) : 0;

                      return (
                        <tr key={product.id} className="hover:bg-slate-100/60 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="p-3.5 font-bold text-[#B89A5A]">
                            {product.sku || `SKU-${product.id}`}
                          </td>
                          <td className="p-3.5 font-sans font-bold text-[#0E1D61] dark:text-slate-100">
                            <div>{product.name}</div>
                            {product.description && (
                              <div className="text-[10px] text-slate-400 font-mono truncate max-w-xs font-normal">
                                {product.description}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5 text-slate-600 dark:text-slate-400 font-sans">
                            {product.category}
                          </td>
                          <td className="p-3.5 text-right font-bold text-slate-600 dark:text-slate-300">
                            ${cost.toFixed(2)}
                          </td>
                          <td className="p-3.5 text-right font-bold text-[#0E1D61] dark:text-emerald-400">
                            ${price.toFixed(2)}
                            {price > cost && (
                              <span className="block text-[9px] text-[#B89A5A] font-normal">
                                {margin}% margin
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-right font-bold text-[#0E1D61] dark:text-white">
                            {product.qty} <span className="text-[10px] text-slate-400 font-normal">{product.uom || 'PCS'}</span>
                            <span className="block text-[9px] text-slate-400 font-normal">
                              reorder: {product.reorder}
                            </span>
                          </td>
                          <td className="p-3.5 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider inline-block ${getStatusClass(product.status)}`}>
                              {getStatusLabel(product.status)}
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenReorder(product)}
                                className="px-2.5 py-1 bg-[#B89A5A]/20 hover:bg-[#B89A5A]/30 text-[#0E1D61] dark:text-[#B89A5A] border border-[#B89A5A]/50 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                Reorder
                              </button>
                              <button
                                onClick={() => handleOpenEditModal(product)}
                                className="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors cursor-pointer text-[10px] font-bold"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(product.id, product.name)}
                                className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-lg border border-rose-500/30 transition-colors cursor-pointer text-[10px] font-bold"
                              >
                                Del
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="8" className="p-8 text-center text-slate-500 font-mono text-xs">
                        No product catalog items found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          <div className="p-4 border-t border-[#B89A5A]/20 bg-[#E8E0D2]/20 dark:bg-slate-900/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
            <div className="text-slate-500 dark:text-slate-400">
              Showing page <span className="font-bold text-[#0E1D61] dark:text-white">{currentPage}</span> of <span className="font-bold text-[#0E1D61] dark:text-white">{totalPages}</span> ({totalItems} total products)
            </div>
            <div className="flex items-center gap-2">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0E1D61] dark:text-slate-300 text-xs"
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
              </select>
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-800 text-[#0E1D61] dark:text-slate-200 font-bold"
              >
                Prev
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-800 text-[#0E1D61] dark:text-slate-200 font-bold"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Add/Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1D61]/60 backdrop-blur-xs">
            <div className="bg-[#FAF7F2] dark:bg-[#0b1224] border-2 border-[#B89A5A]/50 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 text-[#0E1D61] dark:text-slate-100 text-xs">
              <div className="flex justify-between items-center border-b border-[#B89A5A]/20 pb-3">
                <h3 className="font-bold text-sm">
                  {editingProduct ? 'Edit Catalog Product' : 'Register New Inventory Product'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Industrial Barcode Scanner 2D"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      SKU (Stock Keeping Unit)
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Category
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                    >
                      {categoriesList.map((cat) => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Unit of Measure (UOM)
                    </label>
                    <select
                      value={formData.uom}
                      onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono focus:outline-none focus:border-[#B89A5A]"
                    >
                      <option value="PCS">PCS (Pieces)</option>
                      <option value="BOX">BOX (Boxes)</option>
                      <option value="KG">KG (Kilograms)</option>
                      <option value="LTR">LTR (Liters)</option>
                      <option value="SET">SET (Sets)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Primary Supplier
                    </label>
                    <select
                      value={formData.supplierId}
                      onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                    >
                      <option value="">Unassigned</option>
                      {suppliersList.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Unit Cost ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.costPrice}
                      onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Selling Price ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.sellingPrice}
                      onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Initial Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.qty}
                      onChange={(e) => setFormData({ ...formData, qty: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Reorder Threshold
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.reorder}
                      onChange={(e) => setFormData({ ...formData, reorder: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Product Description
                    </label>
                    <textarea
                      rows="2"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A] resize-none"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-[#0E1D61] hover:bg-[#152a8a] text-[#E8E0D2] border border-[#B89A5A] font-bold cursor-pointer transition-all disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : editingProduct ? 'Save Changes' : 'Register Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Reorder Modal */}
        <ReorderModal
          isOpen={isReorderOpen}
          onClose={() => setIsReorderOpen(false)}
          product={reorderProduct}
          onReorderSuccess={handleReorderSuccess}
        />

      </div>
    </MainLayout>
  );
}

export default ProductsPage;
