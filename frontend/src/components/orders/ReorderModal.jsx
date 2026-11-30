import React, { useState, useEffect } from 'react';
import { supplierAPI, warehouseAPI, stockAPI } from '../../services/api';

const ReorderModal = ({ isOpen, onClose, product, onReorderSuccess }) => {
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    supplierId: '',
    supplierName: '',
    warehouseId: '',
    qty: 50,
    unitCost: 0,
    expedited: false,
    notes: '',
  });

  useEffect(() => {
    if (isOpen && product) {
      const defaultQty = Math.max(10, (product.reorder || 5) * 2);
      const defaultCost = Number(product.costPrice || 15.00);
      setFormData({
        supplierId: product.supplierId || '',
        supplierName: product.supplierName || '',
        warehouseId: '',
        qty: defaultQty,
        unitCost: defaultCost,
        expedited: false,
        notes: `Automated replenishment PO for ${product.name} (SKU: ${product.sku || 'N/A'})`,
      });
      loadOptions();
    }
  }, [isOpen, product]);

  const loadOptions = async () => {
    try {
      setLoadingOptions(true);
      setError('');
      const [supRes, whRes] = await Promise.allSettled([
        supplierAPI.getAll({ page: 0, size: 50 }),
        warehouseAPI.getAll(),
      ]);

      if (supRes.status === 'fulfilled') {
        const list = supRes.value?.data?.content || supRes.value?.data || [];
        setSuppliers(list);
        if (!formData.supplierId && list.length > 0) {
          const matched = list.find((s) => s.category === product?.category) || list[0];
          setFormData((prev) => ({
            ...prev,
            supplierId: matched.id,
            supplierName: matched.name,
          }));
        }
      }

      if (whRes.status === 'fulfilled') {
        const list = whRes.value?.data?.content || whRes.value?.data || [];
        setWarehouses(list);
        if (list.length > 0) {
          setFormData((prev) => ({ ...prev, warehouseId: list[0].id }));
        }
      }
    } catch (err) {
      console.warn('Failed to load suppliers/warehouses for reorder modal', err);
    } finally {
      setLoadingOptions(false);
    }
  };

  if (!isOpen || !product) return null;

  const totalEstimated = (Number(formData.qty) || 0) * (Number(formData.unitCost) || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      // 1. Issue the stock replenishment intake / order transaction
      const payload = {
        type: 'IN',
        product: product.name,
        qty: Number(formData.qty),
      };

      await stockAPI.logMovement(payload);

      if (onReorderSuccess) {
        onReorderSuccess({
          productName: product.name,
          qty: formData.qty,
          supplierName: formData.supplierName || 'Primary Vendor',
          totalCost: totalEstimated,
        });
      }

      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to submit replenishment purchase order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1D61]/60 backdrop-blur-xs">
      <div className="bg-[#FAF7F2] dark:bg-[#0b1224] border-2 border-[#B89A5A]/50 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-scale text-[#0E1D61] dark:text-slate-100">
        
        {/* Header */}
        <div className="p-5 border-b border-[#B89A5A]/20 bg-[#E8E0D2]/40 dark:bg-slate-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#B89A5A]/20 border border-[#B89A5A]/50 flex items-center justify-center text-sm font-bold text-[#0E1D61] dark:text-[#B89A5A]">
              PO
            </span>
            <div>
              <h3 className="font-bold text-sm tracking-wide">Generate Purchase Order</h3>
              <p className="text-[11px] text-[#0E1D61]/70 dark:text-slate-400 font-mono">
                Replenish: {product.name} ({product.sku || 'SKU-PENDING'})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-xl font-medium">
              ⚠️ {error}
            </div>
          )}

          {/* Product Summary Pill */}
          <div className="p-3 rounded-xl bg-[#E8E0D2]/30 dark:bg-slate-800/40 border border-[#B89A5A]/30 flex justify-between items-center font-mono">
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Current Stock</span>
              <span className="text-sm font-bold text-rose-500">{product.qty} units</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 uppercase block">Reorder Threshold</span>
              <span className="text-sm font-bold text-[#B89A5A]">{product.reorder} units</span>
            </div>
          </div>

          {/* Supplier Select */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
              Fulfillment Supplier
            </label>
            <select
              value={formData.supplierId}
              onChange={(e) => {
                const s = suppliers.find((x) => String(x.id) === e.target.value);
                setFormData({
                  ...formData,
                  supplierId: e.target.value,
                  supplierName: s ? s.name : '',
                });
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0E1D61] dark:text-slate-200 focus:outline-none focus:border-[#B89A5A]"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category || 'General'})
                </option>
              ))}
            </select>
          </div>

          {/* Destination Warehouse */}
          {warehouses.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                Destination Facility
              </label>
              <select
                value={formData.warehouseId}
                onChange={(e) => setFormData({ ...formData, warehouseId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0E1D61] dark:text-slate-200 focus:outline-none focus:border-[#B89A5A]"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code}) — {w.city || 'Depot'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quantity & Unit Cost */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                Units To Order
              </label>
              <input
                type="number"
                min="1"
                required
                value={formData.qty}
                onChange={(e) => setFormData({ ...formData, qty: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-[#0E1D61] dark:text-slate-200 focus:outline-none focus:border-[#B89A5A]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                Contract Unit Cost ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.unitCost}
                onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-[#0E1D61] dark:text-slate-200 focus:outline-none focus:border-[#B89A5A]"
              />
            </div>
          </div>

          {/* Total Value Banner */}
          <div className="p-3 bg-[#0E1D61] text-[#E8E0D2] rounded-xl flex items-center justify-between border border-[#B89A5A]/40 font-mono">
            <span className="text-[11px] uppercase tracking-wider text-[#B89A5A]">PO Commitment</span>
            <span className="text-sm font-bold">${totalEstimated.toFixed(2)}</span>
          </div>

          {/* Internal Notes */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
              PO Reference & Shipping Instructions
            </label>
            <textarea
              rows="2"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0E1D61] dark:text-slate-200 focus:outline-none focus:border-[#B89A5A] resize-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#0E1D61] hover:bg-[#152a8a] text-[#E8E0D2] border border-[#B89A5A] font-bold tracking-wide shadow-lg shadow-[#0E1D61]/20 cursor-pointer transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {submitting ? 'Transmitting PO...' : 'Confirm & Transmit PO'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReorderModal;
