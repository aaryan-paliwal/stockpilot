import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { stockAPI, supplierAPI } from '../services/api';
import ReorderModal from '../components/orders/ReorderModal';

function LowStockPage() {
  const [alerts, setAlerts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successToast, setSuccessToast] = useState('');
  
  // Reorder Modal states
  const [reorderProduct, setReorderProduct] = useState(null);
  const [isReorderOpen, setIsReorderOpen] = useState(false);

  const fetchAlertsAndSuppliers = async () => {
    try {
      setLoading(true);
      setError('');
      const [alertsRes, suppliersRes] = await Promise.all([
        stockAPI.getLowStockAlerts(),
        supplierAPI.getAll({ page: 0, size: 100 })
      ]);
      setAlerts(alertsRes.data || []);
      setSuppliers(suppliersRes.data?.content || suppliersRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load low stock alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlertsAndSuppliers();
  }, []);

  const getSupplierForCategory = (categoryName) => {
    const matchingSupplier = suppliers.find(
      s => s.category?.toLowerCase() === categoryName?.toLowerCase()
    );
    return matchingSupplier ? matchingSupplier.name : 'Primary Supplier';
  };

  const getSeverity = (alert) => {
    const rawSeverity = String(alert.status || alert.stockLevel || '').trim().toUpperCase();

    if (rawSeverity === 'CRITICAL' || rawSeverity === 'OUT_OF_STOCK') {
      return 'Critical';
    }

    if (rawSeverity === 'LOW' || rawSeverity === 'LOW_STOCK') {
      return 'Low';
    }

    const qty = Number(alert.qty || 0);
    const reorder = Number(alert.reorder || 0);

    if (qty <= 0 || (reorder > 0 && qty <= reorder / 2)) {
      return 'Critical';
    }

    return 'Low';
  };

  const handleReorder = (alertItem, supplierName) => {
    setReorderProduct({
      id: alertItem.id,
      name: alertItem.name,
      sku: alertItem.sku || `SKU-${alertItem.id}`,
      category: alertItem.category,
      qty: alertItem.qty,
      reorder: alertItem.reorder,
      supplierName: supplierName,
    });
    setIsReorderOpen(true);
  };

  const handleReorderSuccess = (details) => {
    setSuccessToast(`Purchase Order transmitted: +${details.qty} units of "${details.productName}" ordered from ${details.supplierName}. Total estimated: $${details.totalCost.toFixed(2)}`);
    fetchAlerts();
    setTimeout(() => setSuccessToast(''), 6000);
  };

  return (
    <MainLayout title="Low Stock Alerts">
      <div className="p-6 relative z-10 space-y-6">
        
        {/* Helper Banner */}
        <div className="bg-[#0b1224]/85 border border-[#1e293b]/70 p-5 rounded-2xl shadow-lg backdrop-blur-sm flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-lg text-amber-400">
            ⚠️
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-slate-200 text-sm">Low stock items require your attention</h4>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
              The products listed below have dropped below their defined reorder thresholds. Click the "Reorder" button to send an automated reorder request directly to the linked supplier.
            </p>
          </div>
        </div>

        {/* Success Toast */}
        {successToast && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-semibold flex items-center gap-3 animate-fade-in">
            <span className="text-lg">✓</span>
            <span>{successToast}</span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}

        {/* Alerts List */}
        {loading ? (
          <div className="text-center text-slate-500 py-12 font-semibold">Loading stock alerts...</div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {alerts.length > 0 ? (
              alerts.map((alert) => {
                const supplierName = getSupplierForCategory(alert.category);
                const ratio = alert.qty / (alert.reorder || 1);
                const progressWidth = Math.min(100, Math.max(0, ratio * 100));
                const severity = getSeverity(alert);
                
                return (
                  <div
                    key={alert.id}
                    className="border-l-4 border-amber-500 bg-[#0b1224]/85 border-r border-[#1e293b]/70 border-t border-b border-[#1e293b]/70 p-5 rounded-r-2xl shadow-lg backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6 transition-all hover:border-slate-800"
                  >
                    <div className="space-y-3 flex-1">
                      <div className="flex items-center gap-3">
                        <p className="font-bold text-slate-200 text-base leading-none">{alert.name}</p>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase font-mono tracking-wider ${
                          severity === 'Critical'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {severity}
                        </span>
                      </div>
                      
                      {/* Progress bar to represent ratio */}
                      <div className="space-y-1.5 max-w-md">
                        <div className="w-full bg-[#141b30] h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${severity === 'Critical' ? 'bg-rose-500' : 'bg-amber-500'}`}
                            style={{ width: `${progressWidth}%` }}
                          />
                        </div>
                        <p className="text-xs text-slate-400 font-mono">
                          Current: <span className="text-white font-bold">{alert.qty} units</span> • Reorder threshold: <span className="text-slate-300 font-semibold">{alert.reorder} units</span>
                        </p>
                      </div>
                      
                      <p className="text-xs text-slate-500">
                        Linked Supplier: <span className="text-blue-400 font-semibold">{supplierName}</span>
                      </p>
                    </div>

                    <button
                      onClick={() => handleReorder(alert, supplierName)}
                      className="w-full sm:w-auto px-5 py-2.5 bg-[#0E1D61] hover:bg-[#152a8a] text-[#E8E0D2] rounded-xl font-bold text-xs transition-all whitespace-nowrap cursor-pointer border border-[#B89A5A] shadow-lg shadow-[#0E1D61]/20 flex items-center justify-center gap-2"
                    >
                      <span>⚡ Issue Purchase Order</span>
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="bg-[#0b1224]/85 border border-[#1e293b]/70 p-12 rounded-2xl text-center text-emerald-400 font-semibold flex flex-col items-center justify-center gap-2">
                <span className="text-2xl">✓</span>
                <span>All inventory stock levels are healthy! No low stock alerts.</span>
              </div>
            )}
          </div>
        )}

        {/* Reorder Modal */}
        <ReorderModal
          isOpen={isReorderOpen}
          onClose={() => setIsReorderOpen(false)}
          product={reorderProduct}
          onReorderSuccess={handleReorderSuccess}
        />

      </div>
    </MainLayout>
  );
}

export default LowStockPage;

