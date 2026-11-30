import React, { useState, useEffect } from 'react';
import { purchaseOrderAPI } from '../../services/api';

const ReceiveGoodsModal = ({ isOpen, onClose, purchaseOrder, onSuccess }) => {
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && purchaseOrder) {
      setNotes(`Warehouse dock intake for PO ${purchaseOrder.poNumber}`);
      setError('');
      // Populate items with remaining quantities
      const initialItems = (purchaseOrder.items || []).map((it) => {
        const remaining = Math.max(0, it.orderedQty - it.receivedQty);
        return {
          purchaseOrderItemId: it.id,
          productId: it.productId,
          productName: it.productName,
          productSku: it.productSku,
          productUom: it.productUom || 'PCS',
          orderedQty: it.orderedQty,
          receivedQty: it.receivedQty,
          remainingQty: remaining,
          qtyReceived: remaining, // default to receiving the rest
          batchNumber: '',
          mfgDate: '',
          expiryDate: '',
        };
      });
      setItems(initialItems);
    }
  }, [isOpen, purchaseOrder]);

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const activeItems = items.filter((it) => Number(it.qtyReceived) > 0);
    if (activeItems.length === 0) {
      setError('Please specify a received quantity greater than 0 for at least one item.');
      return;
    }

    for (const it of activeItems) {
      const qty = Number(it.qtyReceived);
      if (qty > it.remainingQty) {
        setError(`Received quantity for ${it.productName} (${qty}) cannot exceed remaining ordered (${it.remainingQty}).`);
        return;
      }
    }

    try {
      setSubmitting(true);
      setError('');
      const payload = {
        notes,
        items: activeItems.map((it) => ({
          purchaseOrderItemId: it.purchaseOrderItemId,
          qtyReceived: Number(it.qtyReceived),
          batchNumber: it.batchNumber.trim() ? it.batchNumber.trim().toUpperCase() : null,
          expiryDate: it.expiryDate || null,
          mfgDate: it.mfgDate || null,
        })),
      };

      await purchaseOrderAPI.receive(purchaseOrder.id, payload);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to process goods receiving.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !purchaseOrder) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1D61]/50 backdrop-blur-xs">
      <div className="bg-[#FAF8F5] border border-[#B89A5A]/50 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#F4EFE6] border-b border-[#B89A5A]/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow-xs">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-[#0E1D61] text-base">Receiving Dock Intake</h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-[#0E1D61] text-[#E8E0D2]">
                  {purchaseOrder.poNumber}
                </span>
              </div>
              <p className="text-xs text-[#0E1D61]/60">
                Facility: <strong>{purchaseOrder.destinationWarehouseName}</strong> | Supplier: <strong>{purchaseOrder.supplierName}</strong>
              </p>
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
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#0E1D61] mb-1">Dock Inspection / GRN Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Received via Bay 2, intact seals"
              className="w-full text-xs px-3 py-2 bg-white border border-[#B89A5A]/30 rounded-xl focus:outline-hidden focus:border-[#0E1D61]"
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0E1D61]/70">Line Items Receiving & Lot Attribution</h4>

            <div className="space-y-3">
              {items.map((item, index) => (
                <div
                  key={item.purchaseOrderItemId}
                  className="p-3.5 bg-white border border-[#B89A5A]/25 rounded-xl space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <span className="font-bold text-xs text-[#0E1D61] block">{item.productName}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        SKU: {item.productSku || 'N/A'} | UOM: {item.productUom}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">Ordered: <strong>{item.orderedQty}</strong></span>
                      <span className="text-emerald-700">Received: <strong>{item.receivedQty}</strong></span>
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-md font-semibold text-[11px]">
                        Remaining: {item.remainingQty}
                      </span>
                    </div>
                  </div>

                  {/* Input Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Receiving Qty *</label>
                      <input
                        type="number"
                        min="0"
                        max={item.remainingQty}
                        value={item.qtyReceived}
                        onChange={(e) => handleItemChange(index, 'qtyReceived', e.target.value)}
                        className="w-full text-xs font-bold px-2.5 py-1.5 bg-[#FAF8F5] border border-[#B89A5A]/30 rounded-lg focus:outline-hidden focus:border-emerald-600"
                        disabled={item.remainingQty <= 0}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Lot / Batch # (Opt)</label>
                      <input
                        type="text"
                        placeholder="e.g. LOT-2026-A1"
                        value={item.batchNumber}
                        onChange={(e) => handleItemChange(index, 'batchNumber', e.target.value)}
                        className="w-full text-xs uppercase px-2.5 py-1.5 bg-[#FAF8F5] border border-[#B89A5A]/20 rounded-lg focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Mfg Date</label>
                      <input
                        type="date"
                        value={item.mfgDate}
                        onChange={(e) => handleItemChange(index, 'mfgDate', e.target.value)}
                        className="w-full text-xs px-2.5 py-1.5 bg-[#FAF8F5] border border-[#B89A5A]/20 rounded-lg focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Expiry Date (FEFO)</label>
                      <input
                        type="date"
                        value={item.expiryDate}
                        onChange={(e) => handleItemChange(index, 'expiryDate', e.target.value)}
                        className="w-full text-xs px-2.5 py-1.5 bg-[#FAF8F5] border border-[#B89A5A]/20 rounded-lg focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2">
            <svg className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <span className="font-bold">Automated 3-Way Matching & Ledger Update:</span> Receiving stock automatically increments destination warehouse balances, logs an immutable <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono">STOCK_IN</code> transaction, and registers expiration lots for FEFO dispatch.
            </div>
          </div>

          {/* Action buttons */}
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
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-all shadow-md shadow-emerald-900/20 cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Generating GRN & Updating Stock...' : 'Confirm Goods Intake (GRN)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReceiveGoodsModal;
