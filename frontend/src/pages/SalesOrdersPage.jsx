import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { salesOrderAPI } from '../services/api';
import CreateSalesOrderModal from '../components/orders/CreateSalesOrderModal';
import FulfillSalesOrderModal from '../components/orders/FulfillSalesOrderModal';
import ViewSalesShipmentsModal from '../components/orders/ViewSalesShipmentsModal';

function SalesOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [size] = useState(15);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeFulfillSo, setActiveFulfillSo] = useState(null);
  const [activeShipmentsSo, setActiveShipmentsSo] = useState(null);
  const [expandedSoId, setExpandedSoId] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page,
        size,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: searchQuery.trim() || undefined,
      };
      const res = await salesOrderAPI.getAll(params);
      const data = res.data || {};
      setOrders(data.content || []);
      setTotalElements(data.totalElements || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to fetch sales orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchOrders();
  };

  const handleConfirmSo = async (soId) => {
    if (
      !window.confirm(
        'Confirm this Sales Order and lock Available-to-Promise (ATP) stock reservations? This guarantees inventory cannot be over-allocated.'
      )
    ) {
      return;
    }
    try {
      setActionLoadingId(soId);
      await salesOrderAPI.confirm(soId);
      fetchOrders();
    } catch (err) {
      alert(
        err?.response?.data?.message ||
          err?.response?.data?.detail ||
          'Failed to confirm sales order. Check that warehouse has sufficient ATP stock.'
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelSo = async (soId) => {
    const reason = window.prompt(
      'Please enter a reason for cancelling this Sales Order (any active ATP reservations will be released):'
    );
    if (reason === null) return;
    try {
      setActionLoadingId(soId);
      await salesOrderAPI.cancel(soId, reason);
      fetchOrders();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to cancel sales order');
    } finally {
      setActionLoadingId(null);
    }
  };

  const toggleRowExpand = async (so) => {
    if (expandedSoId === so.id) {
      setExpandedSoId(null);
      return;
    }
    if (!so.items || so.items.length === 0) {
      try {
        const res = await salesOrderAPI.getById(so.id);
        setOrders((prev) =>
          prev.map((o) => (o.id === so.id ? { ...o, items: res.data?.items || [] } : o))
        );
      } catch (err) {
        console.error('Failed to load SO items', err);
      }
    }
    setExpandedSoId(so.id);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'CONFIRMED':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'PARTIALLY_SHIPPED':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'SHIPPED':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300';
      case 'CANCELLED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  // KPI Calculations
  const draftCount = orders.filter((o) => o.status === 'DRAFT').length;
  const confirmedCount = orders.filter(
    (o) => o.status === 'CONFIRMED' || o.status === 'PARTIALLY_SHIPPED'
  ).length;
  const shippedCount = orders.filter((o) => o.status === 'SHIPPED').length;
  const totalRevenue = orders.reduce(
    (acc, o) => acc + (Number(o.totalAmount) || 0),
    0
  );

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header with Title and Create Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#B89A5A]/30 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-mono tracking-widest text-[#B89A5A] uppercase font-bold">
                Customer Demand & Outbound Fulfillment
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#0E1D61]/10 text-[#0E1D61] font-bold">
                Phase 4 Part B
              </span>
            </div>
            <h1 className="text-2xl font-black text-[#0E1D61] font-display tracking-tight">
              Sales Orders & ATP Reservations
            </h1>
            <p className="text-xs text-[#0E1D61]/70 mt-0.5">
              Customer sales order reservation engine, Available-to-Promise (ATP) over-allocation prevention, and dock dispatches.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchOrders()}
              className="p-2.5 text-[#0E1D61]/70 hover:text-[#0E1D61] bg-[#FAF8F5] hover:bg-[#E8E0D2] border border-[#B89A5A]/30 rounded-xl transition-all cursor-pointer"
              title="Refresh Orders"
            >
              <svg
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2.5 bg-[#0E1D61] hover:bg-[#0E1D61]/90 text-[#E8E0D2] font-bold text-xs rounded-xl transition-all shadow-md shadow-[#0E1D61]/25 flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Create Sales Order</span>
            </button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-3.5 bg-[#FAF8F5] border border-[#B89A5A]/30 rounded-xl shadow-xs">
            <span className="text-[11px] font-semibold text-slate-500 block">Total Sales Orders</span>
            <span className="text-xl font-black text-[#0E1D61] font-mono mt-0.5 block">
              {totalElements}
            </span>
          </div>
          <div className="p-3.5 bg-blue-50/60 border border-blue-200/60 rounded-xl shadow-xs">
            <span className="text-[11px] font-semibold text-blue-700 block">
              Awaiting Dispatch (ATP Locked)
            </span>
            <span className="text-xl font-black text-blue-900 font-mono mt-0.5 block">
              {confirmedCount}
            </span>
          </div>
          <div className="p-3.5 bg-amber-50/60 border border-amber-200/60 rounded-xl shadow-xs">
            <span className="text-[11px] font-semibold text-amber-700 block">Open Draft Orders</span>
            <span className="text-xl font-black text-amber-900 font-mono mt-0.5 block">
              {draftCount}
            </span>
          </div>
          <div className="p-3.5 bg-emerald-50/60 border border-emerald-200/60 rounded-xl shadow-xs">
            <span className="text-[11px] font-semibold text-emerald-700 block">Fully Shipped</span>
            <span className="text-xl font-black text-emerald-900 font-mono mt-0.5 block">
              {shippedCount}
            </span>
          </div>
        </div>

        {/* Search & Status Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-[#B89A5A]/20 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            {['ALL', 'DRAFT', 'CONFIRMED', 'PARTIALLY_SHIPPED', 'SHIPPED', 'CANCELLED'].map(
              (st) => (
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
              )
            )}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                placeholder="Search SO # or customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#B89A5A]/30 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0E1D61]/20 font-medium text-slate-800"
              />
              <svg
                className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#FAF8F5] border border-[#B89A5A]/30 hover:bg-[#E8E0D2] text-[#0E1D61] rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
            <svg
              className="w-5 h-5 text-red-500 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Main Orders Table */}
        <div className="bg-white/80 border border-[#B89A5A]/30 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] border-b border-[#B89A5A]/20 text-[#0E1D61] font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 w-10"></th>
                  <th className="py-3 px-4">SO Number</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Facility</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Fulfillment</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B89A5A]/15">
                {loading && (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <svg
                          className="animate-spin h-5 w-5 text-[#0E1D61]"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        <span>Loading sales orders...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!loading && orders.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-12 text-center">
                      <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
                        <svg
                          className="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                          />
                        </svg>
                      </div>
                      <h4 className="text-sm font-bold text-slate-800">No Sales Orders Found</h4>
                      <p className="text-xs text-slate-500 mt-1">
                        Create a customer order to test the Available-to-Promise (ATP) reservation engine.
                      </p>
                    </td>
                  </tr>
                )}

                {!loading &&
                  orders.map((so) => {
                    const isExpanded = expandedSoId === so.id;
                    const totalOrd = so.totalOrderedQty || 1;
                    const totalShp = so.totalShippedQty || 0;
                    const fulfillmentPct = Math.min(100, Math.round((totalShp / totalOrd) * 100));

                    return (
                      <React.Fragment key={so.id}>
                        <tr
                          className={`hover:bg-[#FAF8F5]/60 transition-colors ${
                            isExpanded ? 'bg-[#FAF8F5]/40' : ''
                          }`}
                        >
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => toggleRowExpand(so)}
                              className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Expand Line Items"
                            >
                              <svg
                                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                  isExpanded ? 'rotate-90 text-[#0E1D61]' : ''
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="2.5"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                              </svg>
                            </button>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            <div className="flex items-center gap-1.5">
                              <span>{so.soNumber}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-sans font-normal">
                              {so.orderDate || 'Today'}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-800">{so.customerName}</div>
                            {so.customerEmail && (
                              <div className="text-[11px] text-slate-400">{so.customerEmail}</div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-700">{so.warehouseName}</div>
                            <div className="text-[10px] font-mono text-slate-400">{so.warehouseCode}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getStatusBadge(
                                so.status
                              )}`}
                            >
                              {so.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="w-28 mx-auto">
                              <div className="flex justify-between text-[10px] text-slate-500 font-semibold mb-1">
                                <span>{totalShp} / {totalOrd}</span>
                                <span>{fulfillmentPct}%</span>
                              </div>
                              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    fulfillmentPct === 100
                                      ? 'bg-emerald-500'
                                      : fulfillmentPct > 0
                                      ? 'bg-amber-500'
                                      : 'bg-blue-400'
                                  }`}
                                  style={{ width: `${fulfillmentPct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-black text-slate-900 text-sm">
                            ${Number(so.totalAmount || 0).toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* DRAFT Actions */}
                              {so.status === 'DRAFT' && (
                                <button
                                  onClick={() => handleConfirmSo(so.id)}
                                  disabled={actionLoadingId === so.id}
                                  className="px-2.5 py-1 bg-[#0E1D61] hover:bg-[#070F35] text-[#E8E0D2] font-bold rounded-lg border border-[#B89A5A]/50 btn-gold-shimmer transition-all shadow-xs disabled:opacity-50 cursor-pointer text-xs"
                                  title="Confirm order and reserve ATP inventory"
                                >
                                  {actionLoadingId === so.id ? 'Reserving...' : 'Confirm & Reserve ATP'}
                                </button>
                              )}

                              {/* CONFIRMED or PARTIALLY_SHIPPED Actions */}
                              {(so.status === 'CONFIRMED' || so.status === 'PARTIALLY_SHIPPED') && (
                                <button
                                  onClick={() => setActiveFulfillSo(so)}
                                  className="px-2.5 py-1 bg-[#B89A5A] hover:bg-[#A38645] active:bg-[#8F743B] text-[#0E1D61] font-bold rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1 border border-[#B89A5A] text-xs"
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                  </svg>
                                  <span>Fulfill / Ship</span>
                                </button>
                              )}

                              {/* View Shipments Button */}
                              {so.status !== 'DRAFT' && (
                                <button
                                  onClick={() => setActiveShipmentsSo(so)}
                                  className="px-2 py-1 bg-[#FAF8F5] hover:bg-[#E8E0D2] text-[#0E1D61] border border-[#B89A5A]/30 font-semibold rounded-lg transition-colors cursor-pointer text-xs"
                                  title="View Dispatch Manifests"
                                >
                                  Shipments
                                </button>
                              )}

                              {/* Cancel Button */}
                              {so.status !== 'SHIPPED' && so.status !== 'CANCELLED' && (
                                <button
                                  onClick={() => handleCancelSo(so.id)}
                                  disabled={actionLoadingId === so.id}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                  title="Cancel Sales Order"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Expanded Line Items Detail */}
                        {isExpanded && (
                          <tr className="bg-[#FAF8F5]/80 border-b border-[#B89A5A]/20">
                            <td colSpan="8" className="p-4 pl-12">
                              <div className="bg-[#FAF8F5] rounded-xl border border-[#B89A5A]/30 p-3.5 shadow-xs">
                                <h5 className="text-[11px] font-bold text-[#0E1D61] uppercase tracking-wider mb-2.5">
                                  Sales Order Line Items & ATP Reservations
                                </h5>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs bg-white rounded-lg overflow-hidden border border-[#B89A5A]/20">
                                    <thead className="bg-[#F4EFE6] text-[#0E1D61] font-bold border-b border-[#B89A5A]/20">
                                      <tr>
                                        <th className="py-2 px-3">Product Name</th>
                                        <th className="py-2 px-3">SKU</th>
                                        <th className="py-2 px-3 text-center">Ordered</th>
                                        <th className="py-2 px-3 text-center">ATP Reserved</th>
                                        <th className="py-2 px-3 text-center">Shipped</th>
                                        <th className="py-2 px-3 text-center">Remaining</th>
                                        <th className="py-2 px-3 text-right">Unit Price</th>
                                        <th className="py-2 px-3 text-right">Line Total</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#B89A5A]/15">
                                      {(so.items || []).map((it) => (
                                        <tr key={it.id} className="hover:bg-[#FAF8F5]/50">
                                          <td className="py-2 px-3 font-bold text-[#0E1D61]">
                                            {it.productName}
                                          </td>
                                          <td className="py-2 px-3 font-mono text-slate-500">
                                            {it.productSku}
                                          </td>
                                          <td className="py-2 px-3 text-center font-bold text-[#0E1D61]">
                                            {it.orderedQty}
                                          </td>
                                          <td className="py-2 px-3 text-center">
                                            <span
                                              className={`font-semibold px-2 py-0.5 rounded-md font-mono ${
                                                it.reservedQty > 0
                                                  ? 'bg-[#0E1D61]/10 text-[#0E1D61] border border-[#0E1D61]/20 font-bold'
                                                  : 'text-slate-400'
                                              }`}
                                            >
                                              {it.reservedQty}
                                            </span>
                                          </td>
                                          <td className="py-2 px-3 text-center font-bold text-emerald-700">
                                            {it.shippedQty}
                                          </td>
                                          <td className="py-2 px-3 text-center font-semibold text-slate-600">
                                            {Math.max(0, it.orderedQty - it.shippedQty)}
                                          </td>
                                          <td className="py-2 px-3 text-right font-mono text-slate-600">
                                            ${Number(it.unitPrice || 0).toFixed(2)}
                                          </td>
                                          <td className="py-2 px-3 text-right font-mono font-bold text-[#0E1D61]">
                                            ${Number(it.totalPrice || 0).toFixed(2)}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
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
          {totalPages > 1 && (
            <div className="px-4 py-3 bg-[#FAF8F5] border-t border-[#B89A5A]/20 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Page <span className="font-bold text-slate-800">{page + 1}</span> of{' '}
                <span className="font-bold text-slate-800">{totalPages}</span> ({totalElements} orders)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-2.5 py-1 bg-white border border-[#B89A5A]/30 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-2.5 py-1 bg-white border border-[#B89A5A]/30 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Integrated Modals */}
        <CreateSalesOrderModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={() => {
            fetchOrders();
          }}
        />

        {activeFulfillSo && (
          <FulfillSalesOrderModal
            isOpen={!!activeFulfillSo}
            salesOrder={activeFulfillSo}
            onClose={() => setActiveFulfillSo(null)}
            onSuccess={() => {
              fetchOrders();
            }}
          />
        )}

        {activeShipmentsSo && (
          <ViewSalesShipmentsModal
            isOpen={!!activeShipmentsSo}
            salesOrder={activeShipmentsSo}
            onClose={() => setActiveShipmentsSo(null)}
          />
        )}
      </div>
    </MainLayout>
  );
}

export default SalesOrdersPage;
