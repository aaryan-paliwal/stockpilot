import React, { useState, useEffect } from 'react';
import { salesOrderAPI } from '../../services/api';

const FulfillSalesOrderModal = ({ isOpen, onClose, onSuccess, salesOrder }) => {
  const [carrier, setCarrier] = useState('FedEx Ground');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && salesOrder) {
      setError('');
      setCarrier('FedEx Ground');
      setTrackingNumber('');
      setNotes('');

      // Populate items with remaining quantities
      const initialItems = (salesOrder.items || []).map((it) => {
        const remaining = Math.max(0, it.orderedQty - it.shippedQty);
        return {
          salesOrderItemId: it.id,
          productName: it.productName,
          productSku: it.productSku,
          orderedQty: it.orderedQty,
          shippedQty: it.shippedQty,
          remainingQty: remaining,
          qtyToShip: remaining,
          batchNumber: '',
        };
      });

      setItems(initialItems);
    }
  }, [isOpen, salesOrder]);

  const handleQtyChange = (index, value) => {
    setItems((prev) => {
      const updated = [...prev];
      const maxAllowed = updated[index].remainingQty;
      const parsed = Math.max(0, Math.min(maxAllowed, parseInt(value, 10) || 0));
      updated[index] = { ...updated[index], qtyToShip: parsed };
      return updated;
    });
  };

  const handleBatchChange = (index, value) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], batchNumber: value };
      return updated;
    });
  };

  const totalToShip = items.reduce((acc, it) => acc + (Number(it.qtyToShip) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!salesOrder) return;

    const dispatchItems = items.filter((it) => it.qtyToShip > 0);
    if (dispatchItems.length === 0) {
      setError('Please specify at least one product line item with quantity > 0 to dispatch.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const payload = {
        carrier: carrier.trim() || null,
        trackingNumber: trackingNumber.trim() || null,
        notes: notes.trim() || null,
        items: dispatchItems.map((it) => ({
          salesOrderItemId: it.salesOrderItemId,
          qtyToShip: it.qtyToShip,
          batchNumber: it.batchNumber ? it.batchNumber.trim().toUpperCase() : null,
        })),
      };

      await salesOrderAPI.fulfill(salesOrder.id, payload);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        'Failed to fulfill sales order shipment.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !salesOrder) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0E1D61]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F5] rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-[#B89A5A]/50 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#B89A5A]/30 flex items-center justify-between bg-[#F4EFE6]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0E1D61] text-[#E8E0D2] flex items-center justify-center shadow-xs">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#0E1D61]">
                  Fulfill & Dispatch Order
                </h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-[#0E1D61] text-[#E8E0D2]">
                  {salesOrder.soNumber}
                </span>
              </div>
              <p className="text-xs text-[#0E1D61]/70 mt-0.5">
                Customer: <span className="font-semibold text-[#0E1D61]">{salesOrder.customerName}</span> · Facility: <span className="font-semibold text-[#0E1D61]">{salesOrder.warehouseName}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#0E1D61]/50 hover:text-[#0E1D61] p-1.5 rounded-lg hover:bg-[#E8E0D2] transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
            <svg className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1 font-medium">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Dispatch Meta */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-[#B89A5A]/25">
            <div>
              <label className="block text-xs font-bold text-[#0E1D61] uppercase tracking-wider mb-1">
                Logistics Carrier
              </label>
              <input
                type="text"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="e.g. FedEx, UPS, DHL, BlueDart, Freight"
                className="w-full px-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#B89A5A]/30 rounded-lg focus:outline-hidden focus:border-[#0E1D61] font-medium text-[#0E1D61]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0E1D61] uppercase tracking-wider mb-1">
                Tracking / Airway Bill #
              </label>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. TRK-992834-US"
                className="w-full px-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#B89A5A]/30 rounded-lg focus:outline-hidden focus:border-[#0E1D61] font-mono text-[#0E1D61]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#0E1D61] uppercase tracking-wider mb-1">
                Dispatch Notes / Packing Slip Info
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Inspected at dock bay 3, palletized"
                className="w-full px-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#B89A5A]/30 rounded-lg focus:outline-hidden focus:border-[#0E1D61] text-[#0E1D61]"
              />
            </div>
          </div>

          {/* Line Items Receiving / Shipping */}
          <div>
            <h4 className="text-xs font-bold text-[#0E1D61] uppercase tracking-wider mb-2.5">
              Select Quantities to Dispatch
            </h4>
            <div className="overflow-x-auto border border-[#B89A5A]/25 rounded-xl bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4EFE6] border-b border-[#B89A5A]/30 text-xs font-bold text-[#0E1D61] uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3">Product / SKU</th>
                    <th className="py-2.5 px-3 text-center">Ordered</th>
                    <th className="py-2.5 px-3 text-center">Already Shipped</th>
                    <th className="py-2.5 px-3 text-center">Remaining</th>
                    <th className="py-2.5 px-3 w-28 text-center">Qty to Ship</th>
                    <th className="py-2.5 px-3 w-36">Lot / Batch #</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B89A5A]/15">
                  {items.map((it, idx) => (
                    <tr key={it.salesOrderItemId} className="hover:bg-[#FAF8F5]/80">
                      <td className="py-2.5 px-3 font-medium text-[#0E1D61]">
                        <div className="font-bold">{it.productName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{it.productSku}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-slate-600">
                        {it.orderedQty}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-emerald-700">
                        {it.shippedQty}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-[#0E1D61]">
                        {it.remainingQty}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max={it.remainingQty}
                          disabled={it.remainingQty === 0}
                          value={it.qtyToShip}
                          onChange={(e) => handleQtyChange(idx, e.target.value)}
                          className="w-20 px-2.5 py-1 text-center font-bold font-mono text-xs bg-[#FAF8F5] border border-[#B89A5A]/40 rounded-lg focus:outline-hidden focus:border-[#0E1D61] disabled:bg-[#E8E0D2]/50 text-[#0E1D61]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          placeholder="Optional Lot"
                          disabled={it.remainingQty === 0}
                          value={it.batchNumber}
                          onChange={(e) => handleBatchChange(idx, e.target.value)}
                          className="w-full px-2 py-1 text-xs uppercase font-mono bg-[#FAF8F5] border border-[#B89A5A]/30 rounded-lg focus:outline-hidden focus:border-[#0E1D61] disabled:bg-[#E8E0D2]/50 text-[#0E1D61]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Summary */}
          <div className="border-t border-[#B89A5A]/20 bg-[#F4EFE6]/50 p-4 -mx-6 -mb-6 flex items-center justify-between">
            <div className="text-xs text-[#0E1D61]/80">
              Total Units Dispatched in this Shipment:{' '}
              <span className="font-bold text-[#0E1D61] font-mono text-sm">{totalToShip} units</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2 text-xs font-bold text-[#0E1D61] hover:bg-[#E8E0D2] border border-[#B89A5A]/30 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || totalToShip === 0}
                className="px-5 py-2 text-xs font-bold text-[#E8E0D2] bg-[#0E1D61] hover:bg-[#070F35] border border-[#B89A5A] btn-gold-shimmer rounded-xl transition-all shadow-md shadow-[#0E1D61]/25 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-1.5 h-4 w-4 text-[#E8E0D2]" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Dispatching...
                  </>
                ) : (
                  'Dispatch Shipment'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FulfillSalesOrderModal;
