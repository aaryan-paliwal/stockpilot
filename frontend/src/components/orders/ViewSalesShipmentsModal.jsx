import React, { useState, useEffect } from 'react';
import { salesOrderAPI } from '../../services/api';

const ViewSalesShipmentsModal = ({ isOpen, onClose, salesOrder }) => {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && salesOrder) {
      loadShipments();
    }
  }, [isOpen, salesOrder]);

  const loadShipments = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await salesOrderAPI.getShipments(salesOrder.id);
      setShipments(res.data || []);
    } catch (err) {
      setError('Failed to load dispatch manifests and shipments.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !salesOrder) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0E1D61]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F5] rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-[#B89A5A]/50 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#B89A5A]/30 flex items-center justify-between bg-[#F4EFE6]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0E1D61] text-[#E8E0D2] flex items-center justify-center shadow-xs">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#0E1D61]">
                  Dispatches & Shipments
                </h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-[#0E1D61] text-[#E8E0D2]">
                  {salesOrder.soNumber}
                </span>
              </div>
              <p className="text-xs text-[#0E1D61]/70 mt-0.5">
                Customer: <span className="font-semibold text-[#0E1D61]">{salesOrder.customerName}</span> · Destination Facility: <span className="font-semibold text-[#0E1D61]">{salesOrder.warehouseName}</span>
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

        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="flex items-center justify-center py-12 text-[#0E1D61]/60 gap-2">
              <svg className="animate-spin h-5 w-5 text-[#0E1D61]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span className="text-xs font-semibold">Loading shipment manifests...</span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 mb-4">
              {error}
            </div>
          )}

          {!loading && shipments.length === 0 && !error && (
            <div className="text-center py-12">
              <div className="w-12 h-12 bg-[#FAF8F5] text-[#0E1D61]/40 border border-[#B89A5A]/30 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-[#0E1D61]">No Shipments Dispatched Yet</h4>
              <p className="text-xs text-[#0E1D61]/60 mt-1 max-w-sm mx-auto">
                Once this sales order is confirmed, warehouse team can dispatch line items from the fulfillment dock.
              </p>
            </div>
          )}

          {!loading && shipments.length > 0 && (
            <div className="space-y-4">
              {shipments.map((shp) => (
                <div
                  key={shp.id}
                  className="border border-[#B89A5A]/30 rounded-xl p-4 bg-white shadow-xs hover:border-[#B89A5A]/60 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[#B89A5A]/20 pb-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#0E1D61] bg-[#FAF8F5] px-2.5 py-0.5 rounded-md border border-[#B89A5A]/50">
                          {shp.shipmentNumber}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {shp.shippedAt ? new Date(shp.shippedAt).toLocaleString() : ''}
                        </span>
                      </div>
                      <div className="text-xs text-[#0E1D61]/70 mt-1">
                        Carrier: <span className="font-bold text-[#0E1D61]">{shp.carrier || 'Standard Freight'}</span>
                        {shp.trackingNumber && (
                          <> · Tracking: <span className="font-mono text-[#0E1D61] font-bold">{shp.trackingNumber}</span></>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-[#0E1D61]/80 bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-[#B89A5A]/20">
                      Dispatched by User ID: <span className="font-bold text-[#0E1D61] font-mono">{shp.shippedBy}</span>
                    </div>
                  </div>

                  {shp.notes && (
                    <div className="text-xs text-[#0E1D61]/80 italic bg-[#FAF8F5] border border-[#B89A5A]/20 p-2.5 rounded-lg mb-3">
                      Note: {shp.notes}
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F4EFE6] text-[#0E1D61] uppercase font-bold border-b border-[#B89A5A]/20">
                        <tr>
                          <th className="py-2 px-2.5 rounded-l-md">Product</th>
                          <th className="py-2 px-2.5">SKU</th>
                          <th className="py-2 px-2.5">Lot / Batch</th>
                          <th className="py-2 px-2.5 text-right rounded-r-md">Shipped Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#B89A5A]/15">
                        {(shp.items || []).map((it) => (
                          <tr key={it.id} className="hover:bg-[#FAF8F5]/50">
                            <td className="py-2 px-2.5 font-bold text-[#0E1D61]">{it.productName}</td>
                            <td className="py-2 px-2.5 font-mono text-slate-500">{it.productSku}</td>
                            <td className="py-2 px-2.5">
                              {it.batchNumber ? (
                                <span className="bg-[#0E1D61]/10 text-[#0E1D61] px-2 py-0.5 rounded-md font-mono text-[11px] font-bold border border-[#0E1D61]/20">
                                  {it.batchNumber}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">None</span>
                              )}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono font-bold text-emerald-800">
                              {it.shippedQty} pcs
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-[#F4EFE6]/60 border-t border-[#B89A5A]/20 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-[#0E1D61] hover:bg-[#E8E0D2] bg-[#FAF8F5] border border-[#B89A5A]/30 rounded-xl transition-all shadow-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewSalesShipmentsModal;
