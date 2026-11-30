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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </span>
              Dispatches & Shipments: {salesOrder.soNumber}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Customer: <span className="font-semibold text-slate-700">{salesOrder.customerName}</span> · Destination Facility: <span className="font-semibold text-slate-700">{salesOrder.warehouseName}</span>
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

        <div className="p-6">
          {loading && (
            <div className="flex items-center justify-center py-12 text-slate-400 gap-2">
              <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>Loading shipment manifests...</span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-4">
              {error}
            </div>
          )}

          {!loading && shipments.length === 0 && !error && (
            <div className="text-center py-12">
              <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-800">No Shipments Dispatched Yet</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Once this sales order is confirmed, warehouse team can dispatch line items from the fulfillment dock.
              </p>
            </div>
          )}

          {!loading && shipments.length > 0 && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {shipments.map((shp) => (
                <div
                  key={shp.id}
                  className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                          {shp.shipmentNumber}
                        </span>
                        <span className="text-xs text-slate-400">
                          {shp.shippedAt ? new Date(shp.shippedAt).toLocaleString() : ''}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Carrier: <span className="font-semibold text-slate-700">{shp.carrier || 'Standard Freight'}</span>
                        {shp.trackingNumber && (
                          <> · Tracking: <span className="font-mono text-slate-700 font-semibold">{shp.trackingNumber}</span></>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                      Dispatched by User ID: <span className="font-semibold text-slate-800">{shp.shippedBy}</span>
                    </div>
                  </div>

                  {shp.notes && (
                    <div className="text-xs text-slate-600 italic bg-amber-50/50 border border-amber-100 p-2 rounded-lg mb-3">
                      Note: {shp.notes}
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                        <tr>
                          <th className="py-1.5 px-2.5 rounded-l-md">Product</th>
                          <th className="py-1.5 px-2.5">SKU</th>
                          <th className="py-1.5 px-2.5">Lot / Batch</th>
                          <th className="py-1.5 px-2.5 text-right rounded-r-md">Shipped Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(shp.items || []).map((it) => (
                          <tr key={it.id}>
                            <td className="py-2 px-2.5 font-medium text-slate-800">{it.productName}</td>
                            <td className="py-2 px-2.5 font-mono text-slate-500">{it.productSku}</td>
                            <td className="py-2 px-2.5">
                              {it.batchNumber ? (
                                <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold">
                                  {it.batchNumber}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">None</span>
                              )}
                            </td>
                            <td className="py-2 px-2.5 text-right font-bold text-emerald-700">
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

        <div className="px-6 py-3.5 bg-slate-50/60 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all shadow-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewSalesShipmentsModal;
