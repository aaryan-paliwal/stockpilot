import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { warehouseAPI } from '../services/api';

function WarehousesPage() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  // Inventory view modal
  const [viewingWarehouse, setViewingWarehouse] = useState(null);
  const [inventoryList, setInventoryList] = useState([]);
  const [loadingInv, setLoadingInv] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
  });

  const fetchWarehouses = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await warehouseAPI.getAll();
      setWarehouses(res.data?.content || res.data || []);
    } catch (err) {
      setError(err?.message || 'Failed to load warehouses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const handleOpenAddModal = () => {
    setEditingWarehouse(null);
    setFormData({
      name: '',
      code: 'WH-' + Math.floor(100 + Math.random() * 900),
      address: '',
      city: '',
      state: '',
      country: 'USA',
      postalCode: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (wh) => {
    setEditingWarehouse(wh);
    setFormData({
      name: wh.name,
      code: wh.code,
      address: wh.address || '',
      city: wh.city || '',
      state: wh.state || '',
      country: wh.country || 'USA',
      postalCode: wh.postalCode || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingWarehouse) {
        await warehouseAPI.update(editingWarehouse.id, formData);
      } else {
        await warehouseAPI.create(formData);
      }
      setIsModalOpen(false);
      fetchWarehouses();
    } catch (err) {
      alert(err?.message || 'Failed to save warehouse');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (id, name) => {
    if (window.confirm(`Are you sure you want to deactivate facility "${name}"?`)) {
      try {
        await warehouseAPI.delete(id);
        fetchWarehouses();
      } catch (err) {
        alert(err?.message || 'Failed to deactivate warehouse');
      }
    }
  };

  const handleViewInventory = async (wh) => {
    setViewingWarehouse(wh);
    try {
      setLoadingInv(true);
      const res = await warehouseAPI.getInventory(wh.id);
      setInventoryList(res.data?.content || res.data || []);
    } catch (err) {
      console.warn('Failed to load inventory balances', err);
      setInventoryList([]);
    } finally {
      setLoadingInv(false);
    }
  };

  const totalFacilities = warehouses.length;
  const activeFacilities = warehouses.filter((w) => w.active !== false).length;

  return (
    <MainLayout title="Warehouse Management">
      <div className="p-6 relative z-10 space-y-6">
        
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FAF7F2] dark:bg-[#0b1224]/85 border border-[#B89A5A]/30 dark:border-[#1e293b]/70 p-5 rounded-2xl shadow-sm">
            <span className="text-[10px] font-bold text-[#B89A5A] uppercase tracking-wider block font-mono">
              Total Network Facilities
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-[#0E1D61] dark:text-slate-100 font-mono">
                {totalFacilities}
              </span>
              <span className="text-xs text-emerald-500 font-bold">Configured</span>
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#0b1224]/85 border border-[#B89A5A]/30 dark:border-[#1e293b]/70 p-5 rounded-2xl shadow-sm">
            <span className="text-[10px] font-bold text-[#B89A5A] uppercase tracking-wider block font-mono">
              Active Storage Nodes
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-[#0E1D61] dark:text-slate-100 font-mono">
                {activeFacilities}
              </span>
              <span className="text-xs text-[#0E1D61]/70 dark:text-slate-400 font-mono">
                {totalFacilities > 0 ? `${Math.round((activeFacilities / totalFacilities) * 100)}% online` : '0%'}
              </span>
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#0b1224]/85 border border-[#B89A5A]/30 dark:border-[#1e293b]/70 p-5 rounded-2xl shadow-sm">
            <span className="text-[10px] font-bold text-[#B89A5A] uppercase tracking-wider block font-mono">
              Facility Multi-Tenancy
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-[#0E1D61] dark:text-slate-100 font-mono">
                Isolated
              </span>
              <span className="text-xs text-blue-500 font-bold">V13 Schema</span>
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#0b1224]/85 border border-[#B89A5A]/30 dark:border-[#1e293b]/70 p-5 rounded-2xl shadow-sm">
            <span className="text-[10px] font-bold text-[#B89A5A] uppercase tracking-wider block font-mono">
              Transfer Interconnects
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-[#0E1D61] dark:text-slate-100 font-mono">
                Enabled
              </span>
              <span className="text-xs text-amber-500 font-bold">Pessimistic Lock</span>
            </div>
          </div>
        </div>

        {/* Action Header */}
        <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-[#FAF7F2] dark:bg-[#0b1224]/85 border border-[#B89A5A]/30 dark:border-[#1e293b]/70 p-4 rounded-2xl shadow-sm">
          <div>
            <h3 className="font-bold text-[#0E1D61] dark:text-slate-100 text-sm">
              Physical Storage Facilities
            </h3>
            <p className="text-xs text-[#0E1D61]/70 dark:text-slate-400">
              Manage inventory locations, depots, distribution hubs, and stock balances.
            </p>
          </div>
          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center gap-2 bg-[#0E1D61] hover:bg-[#152a8a] text-[#E8E0D2] border border-[#B89A5A] px-5 py-2.5 rounded-xl text-xs font-bold leading-tight transition-all cursor-pointer shadow-lg shadow-[#0E1D61]/10"
          >
            <span>+ Add Warehouse</span>
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}

        {/* Warehouse Grid */}
        {loading ? (
          <div className="text-center text-slate-500 py-12 font-semibold">
            Loading warehouse facilities...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {warehouses.length > 0 ? (
              warehouses.map((wh) => (
                <div
                  key={wh.id}
                  className="bg-[#FAF7F2] dark:bg-[#0b1224]/85 border-2 border-[#B89A5A]/30 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:border-[#B89A5A] transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#B89A5A]/20 text-[#0E1D61] dark:text-[#B89A5A] border border-[#B89A5A]/40 uppercase">
                          {wh.code}
                        </span>
                        <h4 className="font-bold text-base text-[#0E1D61] dark:text-slate-100 mt-1">
                          {wh.name}
                        </h4>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          wh.active !== false
                            ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
                        }`}
                      >
                        {wh.active !== false ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 font-mono">
                      <p>{wh.address || 'Street address unlisted'}</p>
                      <p>
                        {[wh.city, wh.state, wh.postalCode].filter(Boolean).join(', ') || 'Regional Facility'}
                      </p>
                      <p className="text-[11px] text-[#B89A5A]">{wh.country || 'USA'}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 mt-4 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleViewInventory(wh)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#0E1D61] dark:text-[#B89A5A] bg-[#B89A5A]/15 hover:bg-[#B89A5A]/25 border border-[#B89A5A]/40 transition-colors cursor-pointer"
                    >
                      View Stock
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEditModal(wh)}
                        className="px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-[#0E1D61] dark:hover:text-white transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeactivate(wh.id, wh.name)}
                        className="px-2.5 py-1.5 text-xs text-rose-500 hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        Deactivate
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-slate-400 bg-[#FAF7F2] dark:bg-[#0b1224]/85 border border-[#B89A5A]/20 rounded-2xl">
                No warehouses registered. Click "+ Add Warehouse" to create your primary inventory hub.
              </div>
            )}
          </div>
        )}

        {/* Add / Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1D61]/60 backdrop-blur-xs">
            <div className="bg-[#FAF7F2] dark:bg-[#0b1224] border-2 border-[#B89A5A]/50 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-scale text-[#0E1D61] dark:text-slate-100">
              <div className="p-5 border-b border-[#B89A5A]/20 bg-[#E8E0D2]/40 dark:bg-slate-900/60 flex items-center justify-between">
                <h3 className="font-bold text-sm">
                  {editingWarehouse ? 'Edit Warehouse Facility' : 'Register New Warehouse'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                    Facility Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pacific Coast Distribution Hub"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                    Facility Code (Unique)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. WH-SEA-01"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none focus:border-[#B89A5A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 742 Industrial Parkway"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      placeholder="Seattle"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      State / Province
                    </label>
                    <input
                      type="text"
                      placeholder="WA"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      placeholder="98101"
                      value={formData.postalCode}
                      onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0E1D61]/80 dark:text-slate-300 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      placeholder="USA"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:border-[#B89A5A]"
                    />
                  </div>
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
                    {submitting ? 'Saving...' : editingWarehouse ? 'Update Facility' : 'Register Facility'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* View Inventory Modal */}
        {viewingWarehouse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1D61]/60 backdrop-blur-xs">
            <div className="bg-[#FAF7F2] dark:bg-[#0b1224] border-2 border-[#B89A5A]/50 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col text-[#0E1D61] dark:text-slate-100">
              <div className="p-5 border-b border-[#B89A5A]/20 bg-[#E8E0D2]/40 dark:bg-slate-900/60 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm">
                    Facility Inventory: {viewingWarehouse.name} ({viewingWarehouse.code})
                  </h3>
                  <p className="text-[11px] text-[#0E1D61]/70 dark:text-slate-400 font-mono">
                    Multi-location balances tracked under Flyway V13 schema
                  </p>
                </div>
                <button onClick={() => setViewingWarehouse(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto flex-1">
                {loadingInv ? (
                  <div className="text-center text-slate-500 py-8">Querying facility balances...</div>
                ) : inventoryList.length > 0 ? (
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-[#E8E0D2]/50 dark:bg-slate-800/60 text-[#0E1D61] dark:text-slate-300">
                      <tr>
                        <th className="p-2.5 rounded-l-lg">Product ID</th>
                        <th className="p-2.5">Product Name</th>
                        <th className="p-2.5 text-right rounded-r-lg">On Hand</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {inventoryList.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/30">
                          <td className="p-2.5 font-bold text-[#B89A5A]">#{item.productId}</td>
                          <td className="p-2.5 font-sans font-semibold text-[#0E1D61] dark:text-slate-200">
                            {item.productName || `Product #${item.productId}`}
                          </td>
                          <td className="p-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                            {item.qty} units
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center py-8 text-slate-400 font-mono text-xs">
                    No allocated inventory records found for this facility.
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-[#FAF7F2] dark:bg-slate-900 flex justify-end">
                <button
                  onClick={() => setViewingWarehouse(null)}
                  className="px-4 py-2 rounded-xl bg-[#0E1D61] text-[#E8E0D2] text-xs font-bold border border-[#B89A5A]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </MainLayout>
  );
}

export default WarehousesPage;
