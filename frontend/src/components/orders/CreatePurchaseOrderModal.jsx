import React, { useState, useEffect } from 'react';
import { purchaseOrderAPI, supplierAPI, warehouseAPI, productAPI } from '../../services/api';

const CreatePurchaseOrderModal = ({ isOpen, onClose, onSuccess }) => {
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingDependencies, setLoadingDependencies] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [header, setHeader] = useState({
    supplierId: '',
    destinationWarehouseId: '',
    expectedDeliveryDate: '',
    notes: '',
  });

  const [items, setItems] = useState([
    { productId: '', orderedQty: 10, unitCost: 10.0 },
  ]);

  useEffect(() => {
    if (isOpen) {
      loadDependencies();
      setError('');
    }
  }, [isOpen]);

  const loadDependencies = async () => {
    try {
      setLoadingDependencies(true);
      const [supRes, whRes, prodRes] = await Promise.allSettled([
        supplierAPI.getAll({ page: 0, size: 100 }),
        warehouseAPI.getAll(),
        productAPI.getAll({ page: 0, size: 200 }),
      ]);

      const supList = supRes.status === 'fulfilled' ? supRes.value?.data?.content || supRes.value?.data || [] : [];
      const whList = whRes.status === 'fulfilled' ? whRes.value?.data?.content || whRes.value?.data || [] : [];
      const prodList = prodRes.status === 'fulfilled' ? prodRes.value?.data?.content || prodRes.value?.data || [] : [];

      setSuppliers(supList);
      setWarehouses(whList);
      setProducts(prodList);

      setHeader({
        supplierId: supList[0]?.id || '',
        destinationWarehouseId: whList[0]?.id || '',
        expectedDeliveryDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        notes: '',
      });

      if (prodList.length > 0) {
        setItems([
          {
            productId: prodList[0].id,
            orderedQty: 50,
            unitCost: Number(prodList[0].costPrice || 25.0),
          },
        ]);
      }
    } catch (err) {
      setError('Failed to load suppliers, warehouses, or products.');
    } finally {
      setLoadingDependencies(false);
    }
  };

  const handleAddItem = () => {
    const firstProd = products[0];
    setItems((prev) => [
      ...prev,
      {
        productId: firstProd ? firstProd.id : '',
        orderedQty: 10,
        unitCost: firstProd ? Number(firstProd.costPrice || 10.0) : 10.0,
      },
    ]);
  };

  const handleRemoveItem = (index) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const updated = [...prev];
      if (field === 'productId') {
        const prod = products.find((p) => String(p.id) === String(value));
        updated[index] = {
          ...updated[index],
          productId: value,
          unitCost: prod ? Number(prod.costPrice || 10.0) : updated[index].unitCost,
        };
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return updated;
    });
  };

  const totalAmount = items.reduce((acc, it) => {
    const qty = Number(it.orderedQty) || 0;
    const cost = Number(it.unitCost) || 0;
    return acc + qty * cost;
  }, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!header.supplierId || !header.destinationWarehouseId) {
      setError('Please select both a supplier and a destination warehouse.');
      return;
    }
    if (items.some((it) => !it.productId || it.orderedQty <= 0 || it.unitCost < 0)) {
      setError('All line items must have a valid product, quantity > 0, and cost >= 0.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const payload = {
        supplierId: Number(header.supplierId),
        destinationWarehouseId: Number(header.destinationWarehouseId),
        expectedDeliveryDate: header.expectedDeliveryDate || null,
        notes: header.notes,
        items: items.map((it) => ({
          productId: Number(it.productId),
          orderedQty: Number(it.orderedQty),
          unitCost: Number(it.unitCost),
        })),
      };

      await purchaseOrderAPI.create(payload);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to create purchase order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1D61]/50 backdrop-blur-xs">
      <div className="bg-[#FAF8F5] border border-[#B89A5A]/50 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#F4EFE6] border-b border-[#B89A5A]/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0E1D61] text-[#E8E0D2] flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-[#0E1D61] text-base">Create Purchase Order</h3>
              <p className="text-xs text-[#0E1D61]/60">Draft new replenishment manifest with supplier line items</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#0E1D61]/50 hover:text-[#0E1D61] rounded-lg hover:bg-[#E8E0D2] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Header Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0E1D61] mb-1">Target Supplier *</label>
              <select
                value={header.supplierId}
                onChange={(e) => setHeader({ ...header, supplierId: e.target.value })}
                className="w-full text-xs px-3 py-2 bg-white border border-[#B89A5A]/30 rounded-xl focus:outline-hidden focus:border-[#0E1D61]"
                disabled={loadingDependencies}
                required
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.category || 'General'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0E1D61] mb-1">Receiving Facility *</label>
              <select
                value={header.destinationWarehouseId}
                onChange={(e) => setHeader({ ...header, destinationWarehouseId: e.target.value })}
                className="w-full text-xs px-3 py-2 bg-white border border-[#B89A5A]/30 rounded-xl focus:outline-hidden focus:border-[#0E1D61]"
                disabled={loadingDependencies}
                required
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    [{w.code}] {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0E1D61] mb-1">Expected Delivery Date</label>
              <input
                type="date"
                value={header.expectedDeliveryDate}
                onChange={(e) => setHeader({ ...header, expectedDeliveryDate: e.target.value })}
                className="w-full text-xs px-3 py-2 bg-white border border-[#B89A5A]/30 rounded-xl focus:outline-hidden focus:border-[#0E1D61]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0E1D61] mb-1">Order Notes / Ref</label>
              <input
                type="text"
                placeholder="e.g. Q4 Restock order"
                value={header.notes}
                onChange={(e) => setHeader({ ...header, notes: e.target.value })}
                className="w-full text-xs px-3 py-2 bg-white border border-[#B89A5A]/30 rounded-xl focus:outline-hidden focus:border-[#0E1D61]"
              />
            </div>
          </div>

          {/* Line Items Section */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0E1D61]/70">Line Items</h4>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {items.map((item, index) => {
                const selectedProd = products.find((p) => String(p.id) === String(item.productId));
                const lineTotal = (Number(item.orderedQty) || 0) * (Number(item.unitCost) || 0);

                return (
                  <div
                    key={index}
                    className="p-3 bg-white border border-[#B89A5A]/25 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <div className="sm:col-span-5">
                      <select
                        value={item.productId}
                        onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                        className="w-full text-xs px-2.5 py-1.5 bg-[#FAF8F5] border border-[#B89A5A]/20 rounded-lg focus:outline-hidden"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku || 'No SKU'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={item.orderedQty}
                        onChange={(e) => handleItemChange(index, 'orderedQty', e.target.value)}
                        className="w-full text-xs px-2 py-1.5 bg-[#FAF8F5] border border-[#B89A5A]/20 rounded-lg focus:outline-hidden"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <div className="relative">
                        <span className="absolute left-2 top-1.5 text-xs text-slate-400">$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Cost"
                          value={item.unitCost}
                          onChange={(e) => handleItemChange(index, 'unitCost', e.target.value)}
                          className="w-full text-xs pl-5 pr-2 py-1.5 bg-[#FAF8F5] border border-[#B89A5A]/20 rounded-lg focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2 text-right">
                      <span className="text-xs font-mono font-bold text-[#0E1D61]">
                        ${lineTotal.toFixed(2)}
                      </span>
                    </div>

                    <div className="sm:col-span-1 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        disabled={items.length === 1}
                        className={`p-1 rounded-md text-slate-400 hover:text-rose-600 transition-colors ${
                          items.length === 1 ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Total Summary Footer Box */}
          <div className="p-3 bg-[#F4EFE6] rounded-xl border border-[#B89A5A]/30 flex items-center justify-between">
            <div>
              <span className="text-xs text-[#0E1D61]/70">Total Order Valuation</span>
              <p className="text-xs text-slate-500">{items.length} line items specified</p>
            </div>
            <div className="text-right">
              <span className="text-lg font-black text-[#0E1D61] font-mono">
                ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Modal Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-[#0E1D61]/70 hover:text-[#0E1D61] bg-[#E8E0D2]/50 hover:bg-[#E8E0D2] rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || loadingDependencies}
              className="px-5 py-2 text-xs font-bold text-[#E8E0D2] bg-[#0E1D61] hover:bg-[#0E1D61]/90 rounded-xl transition-all shadow-md shadow-[#0E1D61]/20 cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Creating Draft PO...' : 'Create Purchase Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePurchaseOrderModal;
