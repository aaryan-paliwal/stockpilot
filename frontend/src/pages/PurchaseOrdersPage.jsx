import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { purchaseOrderAPI } from '../services/api';
import CreatePurchaseOrderModal from '../components/orders/CreatePurchaseOrderModal';
import ReceiveGoodsModal from '../components/orders/ReceiveGoodsModal';
import ViewReceiptsModal from '../components/orders/ViewReceiptsModal';

function PurchaseOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [size] = useState(15);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeReceivePo, setActiveReceivePo] = useState(null);
  const [activeReceiptsPo, setActiveReceiptsPo] = useState(null);
  const [expandedPoId, setExpandedPoId] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page,
        size,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      };
      const res = await purchaseOrderAPI.getAll(params);
      const data = res.data || {};
      setOrders(data.content || []);
      setTotalElements(data.totalElements || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to fetch purchase orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  const handleIssuePo = async (poId) => {
    if (!window.confirm('Issue this Purchase Order to the supplier? Once issued, goods can be received at the warehouse dock.')) {
      return;
    }
    try {
      setActionLoadingId(poId);
      await purchaseOrderAPI.issue(poId);
      fetchOrders();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to issue purchase order');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelPo = async (poId) => {
    const reason = window.prompt('Please provide a reason for cancelling this Purchase Order:');
    if (reason === null) return;
    try {
      setActionLoadingId(poId);
      await purchaseOrderAPI.cancel(poId, reason);
      fetchOrders();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to cancel purchase order');
    } finally {
      setActionLoadingId(null);
    }
  };

  const toggleRowExpand = async (po) => {
    if (expandedPoId === po.id) {
      setExpandedPoId(null);
      return;
    }
    // If items aren't already loaded, fetch detailed PO
    if (!po.items || po.items.length === 0) {
      try {
        const res = await purchaseOrderAPI.getById(po.id);
        setOrders((prev) =>
          prev.map((o) => (o.id === po.id ? { ...o, items: res.data?.items || [] } : o))
        );
      } catch (err) {
        console.error('Failed to load PO items', err);
      }
    }
    setExpandedPoId(po.id);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'ISSUED':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'PARTIALLY_RECEIVED':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'RECEIVED':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300';
      case 'CANCELLED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  // KPI Calculations
  const draftCount = orders.filter((o) => o.status === 'DRAFT').length;
  const inTransitCount = orders.filter((o) => o.status === 'ISSUED' || o.status === 'PARTIALLY_RECEIVED').length;
  const completedCount = orders.filter((o) => o.status === 'RECEIVED').length;

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header with Title and Create Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#B89A5A]/30 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-mono tracking-widest text-[#B89A5A] uppercase font-bold">
                Supply Chain & Procurement
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#0E1D61]/10 text-[#0E1D61] font-bold">
                Phase 4
              </span>
            </div>
            <h1 className="text-2xl font-black text-[#0E1D61] font-display tracking-tight">
              Purchase Orders & Dock Receiving
            </h1>
            <p className="text-xs text-[#0E1D61]/70 mt-0.5">
              Draft vendor replenishment orders, issue manifests, and verify 3-way matching goods receipts at the warehouse dock.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchOrders()}
              className="p-2.5 text-[#0E1D61]/70 hover:text-[#0E1D61] bg-[#FAF8F5] hover:bg-[#E8E0D2] border border-[#B89A5A]/30 rounded-xl transition-all cursor-pointer"
              title="Refresh Orders"
            >
              <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2.5 bg-[#0E1D61] hover:bg-[#0E1D61]/90 text-[#E8E0D2] font-bold text-xs rounded-xl transition-all shadow-md shadow-[#0E1D61]/25 flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Create Purchase Order</span>
            </button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-3.5 bg-[#FAF8F5] border border-[#B89A5A]/30 rounded-xl shadow-xs">
            <span className="text-[11px] font-semibold text-slate-500 block">Total Orders</span>
            <span className="text-xl font-black text-[#0E1D61] font-mono mt-0.5 block">{totalElements}</span>
          </div>
          <div className="p-3.5 bg-blue-50/60 border border-blue-200/60 rounded-xl shadow-xs">
            <span className="text-[11px] font-semibold text-blue-700 block">In Transit / Issued</span>
            <span className="text-xl font-black text-blue-900 font-mono mt-0.5 block">{inTransitCount}</span>
          </div>
          <div className="p-3.5 bg-amber-50/60 border border-amber-200/60 rounded-xl shadow-xs">
            <span className="text-[11px] font-semibold text-amber-700 block">Open Drafts</span>
            <span className="text-xl font-black text-amber-900 font-mono mt-0.5 block">{draftCount}</span>
          </div>
          <div className="p-3.5 bg-emerald-50/60 border border-emerald-200/60 rounded-xl shadow-xs">
            <span className="text-[11px] font-semibold text-emerald-700 block">Fully Received</span>
            <span className="text-xl font-black text-emerald-900 font-mono mt-0.5 block">{completedCount}</span>
          </div>
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#B89A5A]/20 pb-3">
          {['ALL', 'DRAFT', 'ISSUED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0E1D61] text-[#E8E0D2] shadow-xs'
                  : 'bg-white/70 text-[#0E1D61]/70 hover:bg-[#E8E0D2]/50 border border-[#B89A5A]/20'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError('')} className="underline text-[11px]">Dismiss</button>
          </div>
        )}

        {/* Orders Table */}
        <div className="bg-[#FAF8F5] border border-[#B89A5A]/35 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F4EFE6] border-b border-[#B89A5A]/30 text-[#0E1D61] font-bold text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">PO Number</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Destination Facility</th>
                  <th className="py-3 px-4 text-right">Order Value</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Delivery Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B89A5A]/15 bg-white">
                {loading && (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-500">
                      Loading purchase orders...
                    </td>
                  </tr>
                )}

                {!loading && orders.length === 0 && (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-2">
                        <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span>No purchase orders found matching this filter.</span>
                        <button
                          onClick={() => setIsCreateOpen(true)}
                          className="mt-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          Draft your first Purchase Order
                        </button>
                      </div>
                    </td>
                  </tr>
                )}

                {!loading &&
                  orders.map((po) => {
                    const isExpanded = expandedPoId === po.id;
                    const isActionLoading = actionLoadingId === po.id;

                    return (
                      <React.Fragment key={po.id}>
                        <tr className="hover:bg-[#FAF8F5]/80 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#0E1D61]">
                            <button
                              onClick={() => toggleRowExpand(po)}
                              className="flex items-center gap-1.5 hover:underline text-left cursor-pointer"
                            >
                              <svg
                                className={`w-3.5 h-3.5 transition-transform duration-200 text-slate-400 ${
                                  isExpanded ? 'rotate-90 text-[#0E1D61]' : ''
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2.5}
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                              </svg>
                              <span>{po.poNumber}</span>
                            </button>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            {po.supplierName || 'N/A'}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 mr-1.5">
                              {po.destinationWarehouseCode}
                            </span>
                            <span>{po.destinationWarehouseName}</span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-[#0E1D61]">
                            ${Number(po.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border tracking-wide uppercase ${getStatusBadge(
                                po.status
                              )}`}
                            >
                              {po.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {po.expectedDeliveryDate || 'Flexible'}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* DRAFT Actions */}
                              {po.status === 'DRAFT' && (
                                <>
                                  <button
                                    onClick={() => handleIssuePo(po.id)}
                                    disabled={isActionLoading}
                                    className="px-2.5 py-1 bg-[#0E1D61] hover:bg-[#070F35] text-[#E8E0D2] border border-[#B89A5A]/50 btn-gold-shimmer rounded-lg font-bold text-[11px] transition-all cursor-pointer shadow-xs"
                                  >
                                    Issue
                                  </button>
                                  <button
                                    onClick={() => handleCancelPo(po.id)}
                                    disabled={isActionLoading}
                                    className="px-2 py-1 text-slate-400 hover:text-rose-600 rounded-lg text-[11px] transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}

                              {/* ISSUED or PARTIALLY_RECEIVED Actions */}
                              {(po.status === 'ISSUED' || po.status === 'PARTIALLY_RECEIVED') && (
                                <>
                                  <button
                                    onClick={async () => {
                                      // Ensure full line items are loaded
                                      if (!po.items || po.items.length === 0) {
                                        const res = await purchaseOrderAPI.getById(po.id);
                                        setActiveReceivePo(res.data);
                                      } else {
                                        setActiveReceivePo(po);
                                      }
                                    }}
                                    className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-[11px] transition-all shadow-xs cursor-pointer flex items-center gap-1"
                                  >
                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Receive</span>
                                  </button>

                                  <button
                                    onClick={() => handleCancelPo(po.id)}
                                    disabled={isActionLoading}
                                    className="px-2 py-1 text-slate-400 hover:text-rose-600 rounded-lg text-[11px] transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}

                              {/* GRN History Button */}
                              {(po.status === 'PARTIALLY_RECEIVED' || po.status === 'RECEIVED') && (
                                <button
                                  onClick={() => setActiveReceiptsPo(po)}
                                  className="px-2 py-1 bg-[#F4EFE6] hover:bg-[#E8E0D2] text-[#0E1D61] border border-[#B89A5A]/30 rounded-lg font-semibold text-[11px] transition-colors cursor-pointer"
                                >
                                  GRNs
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Expanded Row for Line Items */}
                        {isExpanded && (
                          <tr className="bg-[#FAF8F5]/50 border-b border-[#B89A5A]/20">
                            <td colSpan="7" className="p-4 pl-10">
                              <div className="bg-white border border-[#B89A5A]/25 rounded-xl p-3.5 shadow-2xs space-y-2">
                                <div className="flex items-center justify-between text-xs font-bold text-[#0E1D61] border-b border-slate-100 pb-1.5">
                                  <span>Purchase Order Line Items</span>
                                  {po.notes && (
                                    <span className="font-normal italic text-slate-500">Note: {po.notes}</span>
                                  )}
                                </div>

                                <div className="divide-y divide-slate-100">
                                  {(po.items || []).map((it) => {
                                    const percent =
                                      it.orderedQty > 0
                                        ? Math.min(100, Math.round((it.receivedQty / it.orderedQty) * 100))
                                        : 0;

                                    return (
                                      <div
                                        key={it.id}
                                        className="py-2 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
                                      >
                                        <div className="sm:col-span-4">
                                          <span className="font-semibold text-slate-900 block">{it.productName}</span>
                                          <span className="text-[10px] font-mono text-slate-500">
                                            SKU: {it.productSku || 'N/A'} | UOM: {it.productUom}
                                          </span>
                                        </div>

                                        <div className="sm:col-span-4 flex items-center gap-2">
                                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                                            <div
                                              className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                                              style={{ width: `${percent}%` }}
                                            />
                                          </div>
                                          <span className="font-mono text-[11px] text-slate-600 shrink-0">
                                            {it.receivedQty}/{it.orderedQty} ({percent}%)
                                          </span>
                                        </div>

                                        <div className="sm:col-span-2 text-right">
                                          <span className="text-[10px] text-slate-400 block">Unit Cost</span>
                                          <span className="font-mono font-medium">${Number(it.unitCost).toFixed(2)}</span>
                                        </div>

                                        <div className="sm:col-span-2 text-right">
                                          <span className="text-[10px] text-slate-400 block">Subtotal</span>
                                          <span className="font-mono font-bold text-[#0E1D61]">
                                            ${Number(it.totalCost).toFixed(2)}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="px-4 py-3 bg-[#F4EFE6] border-t border-[#B89A5A]/25 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Showing page {page + 1} of {totalPages} ({totalElements} total purchase orders)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-2.5 py-1 bg-white border border-[#B89A5A]/30 rounded-lg text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#E8E0D2] transition-colors cursor-pointer"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="px-2.5 py-1 bg-white border border-[#B89A5A]/30 rounded-lg text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#E8E0D2] transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Create PO Modal */}
        <CreatePurchaseOrderModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={fetchOrders}
        />

        {/* Receive Goods Modal */}
        <ReceiveGoodsModal
          isOpen={!!activeReceivePo}
          purchaseOrder={activeReceivePo}
          onClose={() => setActiveReceivePo(null)}
          onSuccess={fetchOrders}
        />

        {/* View Receipts History Modal */}
        <ViewReceiptsModal
          isOpen={!!activeReceiptsPo}
          purchaseOrderId={activeReceiptsPo?.id}
          poNumber={activeReceiptsPo?.poNumber}
          onClose={() => setActiveReceiptsPo(null)}
        />
      </div>
    </MainLayout>
  );
}

export default PurchaseOrdersPage;
