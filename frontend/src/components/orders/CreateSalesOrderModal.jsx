import React, { useState, useEffect } from 'react';
import { salesOrderAPI, warehouseAPI, productAPI } from '../../services/api';

const CreateSalesOrderModal = ({ isOpen, onClose, onSuccess }) => {
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [atpMap, setAtpMap] = useState({});
  const [loadingDependencies, setLoadingDependencies] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [header, setHeader] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    shippingAddress: '',
    warehouseId: '',
    expectedShipDate: '',
    notes: '',
    autoConfirm: false,
  });

  const [items, setItems] = useState([
    { productId: '', orderedQty: 10, unitPrice: 20.0 },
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
      const [whRes, prodRes] = await Promise.allSettled([
        warehouseAPI.getAll(),
        productAPI.getAll({ page: 0, size: 200 }),
      ]);

      const whList = whRes.status === 'fulfilled' ? whRes.value?.data?.content || whRes.value?.data || [] : [];
      const prodList = prodRes.status === 'fulfilled' ? prodRes.value?.data?.content || prodRes.value?.data || [] : [];

      setWarehouses(whList);
      setProducts(prodList);

      const defaultWhId = whList[0]?.id || '';
      setHeader((prev) => ({
        ...prev,
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        shippingAddress: '',
        warehouseId: defaultWhId,
        expectedShipDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
        notes: '',
        autoConfirm: false,
      }));

      if (prodList.length > 0) {
        const firstProd = prodList[0];
        setItems([
          {
            productId: firstProd.id,
            orderedQty: 5,
            unitPrice: Number(firstProd.sellingPrice || 50.0),
          },
        ]);
        if (defaultWhId) {
          fetchAtp(defaultWhId, firstProd.id);
        }
      }
    } catch (err) {
      setError('Failed to load fulfillment facilities or product catalog.');
    } finally {
      setLoadingDependencies(false);
    }
  };

  const fetchAtp = async (whId, prodId) => {
    if (!whId || !prodId) return;
    const key = `${whId}_${prodId}`;
    try {
      const res = await salesOrderAPI.checkAtp(whId, prodId);
      if (res?.data) {
        setAtpMap((prev) => ({ ...prev, [key]: res.data }));
      }
    } catch (e) {
      // Silently catch ATP lookup errors
    }
  };

  const handleWarehouseChange = (whId) => {
    setHeader((prev) => ({ ...prev, warehouseId: whId }));
    items.forEach((it) => {
      if (it.productId) {
        fetchAtp(whId, it.productId);
      }
    });
  };

  const handleAddItem = () => {
    const firstProd = products[0];
    const newProdId = firstProd ? firstProd.id : '';
    setItems((prev) => [
      ...prev,
      {
        productId: newProdId,
        orderedQty: 1,
        unitPrice: firstProd ? Number(firstProd.sellingPrice || 10.0) : 10.0,
      },
    ]);
    if (header.warehouseId && newProdId) {
      fetchAtp(header.warehouseId, newProdId);
    }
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
          unitPrice: prod ? Number(prod.sellingPrice || 10.0) : updated[index].unitPrice,
        };
        if (header.warehouseId && value) {
          fetchAtp(header.warehouseId, value);
        }
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return updated;
    });
  };

  const totalAmount = items.reduce((acc, it) => {
    const qty = Number(it.orderedQty) || 0;
    const price = Number(it.unitPrice) || 0;
    return acc + qty * price;
  }, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!header.customerName.trim()) {
      setError('Customer name is required.');
      return;
    }
    if (!header.warehouseId) {
      setError('Please select a fulfillment warehouse.');
      return;
    }
    if (items.some((it) => !it.productId || it.orderedQty <= 0 || it.unitPrice < 0)) {
      setError('All line items must have a valid product, quantity > 0, and unit price >= 0.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const payload = {
        customerName: header.customerName.trim(),
        customerEmail: header.customerEmail.trim() || null,
        customerPhone: header.customerPhone.trim() || null,
        shippingAddress: header.shippingAddress.trim() || null,
        warehouseId: Number(header.warehouseId),
        expectedShipDate: header.expectedShipDate || null,
        notes: header.notes,
        autoConfirm: header.autoConfirm,
        items: items.map((it) => ({
          productId: Number(it.productId),
          orderedQty: parseInt(it.orderedQty, 10),
          unitPrice: parseFloat(it.unitPrice),
        })),
      };

      await salesOrderAPI.create(payload);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        'Failed to create sales order.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </span>
              Create Sales Order (SO)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Draft customer demand and check Available-to-Promise (ATP) reservations
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2">
            <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1 font-medium">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Customer & Fulfillment Facility */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Apex Global Corp / Acme Logistics"
                value={header.customerName}
                onChange={(e) => setHeader({ ...header, customerName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Fulfillment Facility *
              </label>
              <select
                required
                value={header.warehouseId}
                onChange={(e) => handleWarehouseChange(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
              >
                <option value="">Select Fulfillment Warehouse...</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name} ({wh.code}) {!wh.isActive ? '[Inactive]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Customer Email
              </label>
              <input
                type="email"
                placeholder="procurement@customer.com"
                value={header.customerEmail}
                onChange={(e) => setHeader({ ...header, customerEmail: e.target.value })}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Customer Phone
              </label>
              <input
                type="tel"
                placeholder="+1 (555) 019-2834"
                value={header.customerPhone}
                onChange={(e) => setHeader({ ...header, customerPhone: e.target.value })}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Shipping Destination Address
              </label>
              <input
                type="text"
                placeholder="Street address, city, state, postal code"
                value={header.shippingAddress}
                onChange={(e) => setHeader({ ...header, shippingAddress: e.target.value })}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Expected Ship Date
              </label>
              <input
                type="date"
                value={header.expectedShipDate}
                onChange={(e) => setHeader({ ...header, expectedShipDate: e.target.value })}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Order Notes / Special Instructions
              </label>
              <input
                type="text"
                placeholder="e.g. Fragile shipment, liftgate delivery required"
                value={header.notes}
                onChange={(e) => setHeader({ ...header, notes: e.target.value })}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                Order Line Items
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-semibold">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              </h4>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                </svg>
                Add Line Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((it, idx) => {
                const atpData = header.warehouseId && it.productId ? atpMap[`${header.warehouseId}_${it.productId}`] : null;
                const atpQty = atpData ? atpData.atpQty : null;
                const isOverAtp = atpQty !== null && it.orderedQty > atpQty;

                return (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl flex flex-col md:flex-row items-start md:items-center gap-3 transition-all"
                  >
                    <div className="flex-1 w-full md:w-auto">
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Product / SKU
                      </label>
                      <select
                        required
                        value={it.productId}
                        onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800"
                      >
                        <option value="">Select Product...</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku}) — ${Number(p.sellingPrice || 0).toFixed(2)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="w-32">
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Ordered Qty
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={it.orderedQty}
                        onChange={(e) => handleItemChange(idx, 'orderedQty', Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className={`w-full px-3 py-1.5 text-sm bg-white border rounded-lg focus:outline-hidden focus:ring-2 text-slate-800 font-semibold ${
                          isOverAtp
                            ? 'border-amber-400 bg-amber-50/50 focus:ring-amber-500/20'
                            : 'border-slate-200 focus:ring-blue-500/20'
                        }`}
                      />
                    </div>

                    <div className="w-32">
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Unit Price ($)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={it.unitPrice}
                        onChange={(e) => handleItemChange(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-semibold"
                      />
                    </div>

                    <div className="w-32 text-right">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Line Total
                      </div>
                      <div className="text-sm font-bold text-slate-800 py-1.5">
                        ${((Number(it.orderedQty) || 0) * (Number(it.unitPrice) || 0)).toFixed(2)}
                      </div>
                    </div>

                    {/* Live ATP Badge */}
                    <div className="w-full md:w-44 text-xs">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Live ATP Status
                      </div>
                      {atpData ? (
                        <div
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                            isOverAtp
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isOverAtp ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          />
                          ATP: {atpData.atpQty} (OH: {atpData.onHandQty}, Res: {atpData.reservedQty})
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Select facility</span>
                      )}
                    </div>

                    <div className="pt-5">
                      <button
                        type="button"
                        disabled={items.length === 1}
                        onClick={() => handleRemoveItem(idx)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          items.length === 1
                            ? 'text-slate-300 cursor-not-allowed'
                            : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Auto Confirm Toggle & Summary */}
          <div className="border-t border-slate-100 pt-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={header.autoConfirm}
                onChange={(e) => setHeader({ ...header, autoConfirm: e.target.checked })}
                className="w-4 h-4 text-blue-600 border-slate-300 rounded-sm focus:ring-blue-500"
              />
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Auto-Confirm & Lock ATP Reservation
                </div>
                <div className="text-[11px] text-slate-500">
                  Immediately reserves warehouse stock; prevents concurrent allocation
                </div>
              </div>
            </label>

            <div className="flex items-center gap-3 w-full md:w-auto justify-end">
              <div className="text-right">
                <span className="text-xs text-slate-500 uppercase tracking-wider block">Grand Total</span>
                <span className="text-xl font-black text-slate-900">${totalAmount.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="border-t border-slate-100 pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || loadingDependencies}
              className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl transition-all shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-1.5 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </>
              ) : (
                'Create Sales Order'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateSalesOrderModal;
