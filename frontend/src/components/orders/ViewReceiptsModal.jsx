import React, { useState, useEffect } from 'react';
import { purchaseOrderAPI } from '../../services/api';

const ViewReceiptsModal = ({ isOpen, onClose, purchaseOrderId, poNumber }) => {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && purchaseOrderId) {
      loadReceipts();
    }
  }, [isOpen, purchaseOrderId]);

  const loadReceipts = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await purchaseOrderAPI.getReceipts(purchaseOrderId);
      setReceipts(res.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load receipt history.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1D61]/50 backdrop-blur-xs">
      <div className="bg-[#FAF8F5] border border-[#B89A5A]/50 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#F4EFE6] border-b border-[#B89A5A]/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-900 text-white flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-[#0E1D61] text-base">Goods Receipt Notes (GRN)</h3>
              <p className="text-xs text-[#0E1D61]/60">Intake history for Purchase Order <strong>{poNumber}</strong></p>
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading && (
            <div className="py-8 text-center text-xs text-slate-500">
              Loading goods receipt notes...
            </div>
          )}

          {error && (
            <div className="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl">
              {error}
            </div>
          )}

          {!loading && !error && receipts.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">
              No goods have been received against this purchase order yet.
            </div>
          )}

          {!loading && receipts.length > 0 && (
            <div className="space-y-4">
              {receipts.map((gr) => (
                <div
                  key={gr.id}
                  className="p-4 bg-white border border-[#B89A5A]/30 rounded-xl shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <span className="font-mono font-bold text-xs text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {gr.grnNumber}
                      </span>
                      <span className="text-xs text-slate-500 ml-2">
                        Facility: <strong>{gr.warehouseName}</strong> [{gr.warehouseCode}]
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {gr.receivedAt ? new Date(gr.receivedAt).toLocaleString() : 'N/A'}
                    </div>
                  </div>

                  {gr.notes && (
                    <p className="text-xs text-slate-600 italic bg-[#FAF8F5] p-2 rounded-lg border border-[#B89A5A]/15">
                      "{gr.notes}"
                    </p>
                  )}

                  {/* Items list */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Received Line Items
                    </span>
                    <div className="divide-y divide-slate-100">
                      {(gr.items || []).map((it) => (
                        <div key={it.id} className="py-1.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-[#0E1D61]">{it.productName}</span>
                            <span className="text-slate-400 font-mono text-[10px] ml-1.5">
                              ({it.productSku || 'SKU N/A'})
                            </span>
                            {it.batchNumber && (
                              <span className="ml-2 text-[10px] font-mono bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200">
                                Lot: {it.batchNumber}
                              </span>
                            )}
                          </div>
                          <span className="font-bold text-emerald-700 font-mono">
                            +{it.qtyReceived} units
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#F4EFE6] border-t border-[#B89A5A]/30 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-[#0E1D61] bg-[#E8E0D2] hover:bg-[#E8E0D2]/80 rounded-xl transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewReceiptsModal;
