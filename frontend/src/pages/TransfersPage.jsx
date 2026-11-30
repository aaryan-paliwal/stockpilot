import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { transferAPI, warehouseAPI, productAPI } from '../services/api';

function TransfersPage() {
  const [transfers, setTransfers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Initiate Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const [formData, setFormData] = useState({
    sourceWarehouseId: '',
    destWarehouseId: '',
    productId: '',
    qty: 10,
    notes: '',
  });

  const fetchTransfers = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await transferAPI.getAll();
      setTransfers(res.data?.content || res.data || []);
    } catch (err) {
      setError(err?.message || 'Failed to load warehouse transfers');
    } finally {
      setLoading(false);
    }
  };

  const loadDropdownOptions = async () => {
    try {
      const [whRes, prodRes] = await Promise.allSettled([
        warehouseAPI.getAll(),
        productAPI.getAll({ page: 0, size: 100 }),
      ]);

      if (whRes.status === 'fulfilled') {
        const whList = whRes.value?.data?.content || whRes.value?.data || [];
        setWarehouses(whList);
        if (whList.length >= 2) {
          setFormData((prev) => ({
            ...prev,
            sourceWarehouseId: whList[0].id,
            destWarehouseId: whList[1].id,
          }));
        } else if (whList.length === 1) {
          setFormData((prev) => ({
            ...prev,
            sourceWarehouseId: whList[0].id,
            destWarehouseId: whList[0].id,
          }));
        }
      }

      if (prodRes.status === 'fulfilled') {
        const prodList = prodRes.value?.data?.content || prodRes.value?.data || [];
        setProducts(prodList);
        if (prodList.length > 0) {
          setFormData((prev) => ({ ...prev, productId: prodList[0].id }));
        }
      }
    } catch (err) {
      console.warn('Failed to load transfer dropdown dependencies', err);
    }
  };

  useEffect(() => {
    fetchTransfers();
    loadDropdownOptions();
  }, []);

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleInitiate = async (e) => {
    e.preventDefault();
    if (formData.sourceWarehouseId === formData.destWarehouseId) {
      alert('Source and Destination facilities cannot be identical.');
      return;
    }

    setSubmitting(true);
    try {
      await transferAPI.initiate({
        sourceWarehouseId: Number(formData.sourceWarehouseId),
        destWarehouseId: Number(formData.destWarehouseId),
        productId: Number(formData.productId),
        qty: Number(formData.qty),
        notes: formData.notes,
      });
      setIsModalOpen(false);
      fetchTransfers();
    } catch (err) {
      alert(err?.message || 'Failed to initiate transfer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id) => {
    setActionLoading(id);
    try {
      await transferAPI.approve(id);
      fetchTransfers();
    } catch (err) {
      alert(err?.message || 'Failed to approve transfer');
    } finally {
      setActionLoading(null);
    }
  };

  const handleComplete = async (id) => {
    setActionLoading(id);
    try {
      await transferAPI.complete(id);
      fetchTransfers();
    } catch (err) {
      alert(err?.message || 'Failed to complete transfer and mutate ledger');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (id) => {
    if (window.confirm('Cancel this transfer request?')) {
      setActionLoading(id);
      try {
        await transferAPI.cancel(id);
        fetchTransfers();
      } catch (err) {
        alert(err?.message || 'Failed to cancel transfer');
      } finally {
        setActionLoading(null);
      }
    }
  };

  const filteredTransfers = transfers.filter((t) => {
    if (filterStatus === 'ALL') return true;
    return t.status === filterStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'INITIATED':
        return 'bg-blue-500/10 text-blue-600 border border-blue-500/30';
      case 'APPROVED':
        return 'bg-amber-500/10 text-amber-600 border border-amber-500/30';
      case 'COMPLETED':
        return 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/30';
      case 'CANCELLED':
        return 'bg-rose-500/10 text-rose-500 border border-rose-500/30';
      default:
        return 'bg-slate-500/10 text-slate-500 border border-slate-500/30';
    }
  };

  return (
    <MainLayout title="Warehouse Transfers">
      <div className="p-6 relative z-10 space-y-6">
        
        {/* Controls & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-[#FAF7F2] dark:bg-[#0b1224]/85 border border-[#B89A5A]/30 dark:border-[#1e293b]/70 p-4 rounded-2xl shadow-sm">
          {/* Status Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1 bg-[#E8E0D2]/50 dark:bg-slate-900 border border-[#B89A5A]/30 rounded-xl">
            {['ALL', 'INITIATED', 'APPROVED', 'COMPLETED', 'CANCELLED'].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  filterStatus === s
                    ? 'bg-[#0E1D61] text-[#E8E0D2] shadow-sm'
                    : 'text-[#0E1D61]/70 dark:text-slate-400 hover:text-[#0E1D61] dark:hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <button
            onClick={handleOpenModal}
            disabled={warehouses.length < 2}
            className="flex items-center justify-center gap-2 bg-[#0E1D61] hover:bg-[#152a8a] disabled:opacity-50 text-[#E8E0D2] border border-[#B89A5A] px-5 py-2.5 rounded-xl text-xs font-bold leading-tight transition-all cursor-pointer shadow-lg shadow-[#0E1D61]/10"
          >
            <span>+ Initiate Transfer</span>
          </button>
        </div>

        {/* Warning if fewer than 2 facilities */}
        {warehouses.length < 2 && (
          <div className="p-4 bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 rounded-xl text-xs flex items-center gap-2">
            <span>ℹ️</span>
            <span>You need at least 2 registered warehouse facilities to initiate inter-facility inventory transfers.</span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}

        {/* Transfers Table */}
        <div className="bg-[#FAF7F2] dark:bg-[#0b1224]/85 border-2 border-[#B89A5A]/30 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-5 border-b border-[#B89A5A]/20 bg-[#E8E0D2]/30 dark:bg-slate-900/40 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-sm text-[#0E1D61] dark:text-slate-100">
                Inter-Facility Stock Ledger Transfers
              </h3>
              <p className="text-[11px] text-[#0E1D61]/70 dark:text-slate-400 font-mono">
                Pessimistic row-locked transfer state machine (Initiated → Approved → Completed)
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-[#B89A5A]">
              {filteredTransfers.length} records
            </span>
          </div>

          {loading ? (
            <div className="text-center text-slate-500 py-12 font-semibold">
              Loading transfer manifest records...
            </div>
          ) : filteredTransfers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#E8E0D2]/50 dark:bg-slate-800/60 text-[#0E1D61] dark:text-slate-300">
                  <tr>
                    <th className="p-3.5">ID / Ref</th>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Source Facility</th>
                    <th className="p-3.5">Destination</th>
                    <th className="p-3.5 text-right">Units</th>
                    <th className="p-3.5 text-center">Lifecycle Status</th>
                    <th className="p-3.5 text-right">State Machine Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredTransfers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="p-3.5 font-bold text-[#B89A5A]">#{t.id}</td>
                      <td className="p-3.5 font-sans font-semibold text-[#0E1D61] dark:text-slate-200">
                        {t.productName || `Product #${t.productId}`}
                      </td>
                      <td className="p-3.5 text-slate-600 dark:text-slate-400">
                        {t.sourceWarehouseName || `WH #${t.sourceWarehouseId}`}
                      </td>
                      <td className="p-3.5 text-slate-600 dark:text-slate-400">
                        {t.destWarehouseName || `WH #${t.destWarehouseId}`}
                      </td>
                      <td className="p-3.5 text-right font-bold text-[#0E1D61] dark:text-slate-100">
                        {t.qty}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(t.status)}`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-1.5">
                        {t.status === 'INITIATED' && (
                          <>
                            <button
                              onClick={() => handleApprove(t.id)}
                              disabled={actionLoading === t.id}
                              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-500/20 text-amber-700 hover:bg-amber-500/30 border border-amber-500/40 cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleCancel(t.id)}
                              disabled={actionLoading === t.id}
                              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/30 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {t.status === 'APPROVED' && (
                          <>
                            <button
                              onClick={() => handleComplete(t.id)}
                              disabled={actionLoading === t.id}
                              className="px-3 py-1 text-[11px] font-bold rounded-lg bg-emerald-500/20 text-emerald-700 hover:bg-emerald-500/30 border border-emerald-500/40 cursor-pointer"
                            >
                              Complete Intake
                            </button>
                            <button
                              onClick={() => handleCancel(t.id)}
                              disabled={actionLoading === t.id}
                              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/30 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {(t.status === 'COMPLETED' || t.status === 'CANCELLED') && (
                          <span className="text-[10px] text-slate-400">Locked / Settled</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs">
              No transfer manifest records matching filter criteria.
            </div>
          )}
        </div>

        {/* Initiate Transfer Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1D61]/60 backdrop-blur-xs">
            <div className="bg-[#FAF7F2] dark:bg-[#0b1224] border-2 border-[#B89A5A]/50 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-scale text-[#0E1D61] dark:text-slate-100">
              <div className="p-5 border-b border-[#B89A5A]/20 bg-[#E8E0D2]/40 dark:bg-slate-900/60 flex items-center justify-between">
                <h3 className="font-bold text-sm">Initiate Inter-Warehouse Transfer</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                  ✕
                </button>
              </div>

              <form onSubmit={handleInitiate} className="p-6 space-y-4 text-xs">
                {/* Source Warehouse */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                    Source Storage Facility
                  </label>
                  <select
                    value={formData.sourceWarehouseId}
                    onChange={(e) => setFormData({ ...formData, sourceWarehouseId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Destination Warehouse */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                    Destination Storage Facility
                  </label>
                  <select
                    value={formData.destWarehouseId}
                    onChange={(e) => setFormData({ ...formData, destWarehouseId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Product Select */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                    Target Inventory Product
                  </label>
                  <select
                    value={formData.productId}
                    onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku || 'SKU-N/A'}) — On hand: {p.qty}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Transfer Qty */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                    Transfer Quantity (Units)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.qty}
                    onChange={(e) => setFormData({ ...formData, qty: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none focus:border-[#B89A5A]"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                    Transfer Manifest / Reason
                  </label>
                  <textarea
                    rows="2"
                    placeholder="e.g. Replenishing retail distribution hub prior to seasonal sale"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A] resize-none"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-[#0E1D61] hover:bg-[#152a8a] text-[#E8E0D2] border border-[#B89A5A] font-bold cursor-pointer transition-all disabled:opacity-50"
                  >
                    {submitting ? 'Initiating...' : 'Submit Transfer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </MainLayout>
  );
}

export default TransfersPage;
