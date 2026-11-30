import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LandingPage = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="bg-[#E8E0D2] text-[#0E1D61] min-h-screen bg-grid-pattern relative transition-colors duration-200 font-sans selection:bg-[#0E1D61] selection:text-[#E8E0D2]">
      {/* Ambient background glow elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[85%] h-[500px] bg-gradient-to-b from-[#B89A5A]/25 via-[#0E1D61]/15 to-transparent rounded-full blur-[110px] pointer-events-none z-0" />

      {/* --- TOP LANDING NAVBAR --- */}
      <header className="sticky top-0 z-50 backdrop-blur-md border-b border-[#B89A5A]/35 bg-[#E8E0D2]/90">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <img
              src="/logo.svg"
              alt="StockPilot"
              className="w-11 h-11 rounded-xl border-2 border-[#B89A5A] shadow-md shadow-[#0E1D61]/20 object-cover transition-transform hover:scale-105"
            />
            <div>
              <span className="text-xl font-extrabold tracking-tight block text-[#0E1D61] leading-none font-display">
                StockPilot
              </span>
              <span className="text-[9px] text-[#B89A5A] font-mono tracking-wider uppercase font-bold">
                Smart Inventory · Atlas Edition
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-[#0E1D61]/70">
            <a href="#features" className="hover:text-[#0E1D61] transition-colors">
              Features
            </a>
            <a href="#preview" className="hover:text-[#0E1D61] transition-colors">
              System Preview
            </a>
            <a href="#workflow" className="hover:text-[#0E1D61] transition-colors">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-[#0E1D61] transition-colors">
              Pricing
            </a>
          </nav>

          {/* Action Buttons - Desktop */}
          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="px-4 py-2 border border-[#B89A5A]/40 hover:bg-[#FAF8F5]/60 rounded-xl text-xs font-bold text-[#0E1D61] transition-all cursor-pointer shadow-xs"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/register')}
              className="px-5 py-2.5 btn-gold-shimmer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] bg-[#0E1D61] hover:bg-[#162C8C] text-[#E8E0D2] border border-[#B89A5A] rounded-xl text-xs font-bold shadow-md shadow-[#0E1D61]/25 flex items-center gap-1.5 cursor-pointer"
            >
              <span>Get Started Free</span>
              <span className="text-sm font-black">&rarr;</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-[#0E1D61]/70 hover:text-[#0E1D61] hover:bg-[#B89A5A]/20 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#FAF8F5] border-b border-[#B89A5A]/35 px-6 py-4 space-y-3 animate-in slide-in-from-top-2 duration-150">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-bold text-[#0E1D61] py-1"
            >
              Features
            </a>
            <a
              href="#preview"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-bold text-[#0E1D61] py-1"
            >
              System Preview
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-bold text-[#0E1D61] py-1"
            >
              Pricing
            </a>
            <div className="pt-3 border-t border-[#B89A5A]/20 flex flex-col gap-2">
              <button
                onClick={() => navigate('/login')}
                className="w-full py-2.5 text-center font-bold text-xs border border-[#B89A5A]/40 rounded-xl text-[#0E1D61]"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate('/register')}
                className="w-full py-2.5 text-center font-bold text-xs bg-[#0E1D61] text-[#E8E0D2] border border-[#B89A5A] rounded-xl shadow-md"
              >
                Get Started Free &rarr;
              </button>
            </div>
          </div>
        )}
      </header>

      {/* --- HERO SECTION --- */}
      <main className="max-w-7xl mx-auto px-6 pt-16 pb-24 relative z-10 space-y-24">
        <div className="text-center space-y-6 max-w-3xl mx-auto pt-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-[#0E1D61]/10 text-[#0E1D61] border border-[#B89A5A]/40 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#0E1D61] animate-pulse" />
            <span>StockPilot 2.0 Engine Now Live · Atlas Edition</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-[#0E1D61] tracking-tight leading-[1.1] font-display">
            Smart Inventory Control for Modern{' '}
            <span className="text-[#B89A5A]">Warehouses</span>
          </h1>

          <p className="text-base sm:text-lg text-[#0E1D61]/75 max-w-2xl mx-auto leading-relaxed">
            Eliminate stockouts, streamline vendor replenishment, lock Available-to-Promise (ATP) reservations, and audit real-time stock velocity with an immutable compliance ledger.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full sm:w-auto px-8 py-3.5 btn-gold-shimmer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] bg-[#0E1D61] hover:bg-[#162C8C] text-[#E8E0D2] border border-[#B89A5A] rounded-2xl text-sm font-extrabold shadow-xl shadow-[#0E1D61]/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Launch Live Dashboard</span>
              <span>&rarr;</span>
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto px-8 py-3.5 border border-[#B89A5A]/40 bg-[#FAF8F5] hover:bg-[#E8E0D2]/80 text-[#0E1D61] rounded-2xl text-sm font-bold transition-all shadow-xs cursor-pointer"
            >
              Sign In to Workspace
            </button>
          </div>
        </div>

        {/* --- LIVE INTERACTIVE MOCKUP FRAME --- */}
        <div
          id="preview"
          className="bg-[#FAF8F5]/90 border-2 border-[#B89A5A]/40 rounded-3xl p-4 sm:p-6 shadow-2xl backdrop-blur-xl relative"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#B89A5A]/30 mb-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-500" />
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <div className="w-3 h-3 rounded-full bg-[#B89A5A]" />
              <span className="ml-2 text-xs font-mono text-[#0E1D61]/70">
                stockpilot.app/dashboard
              </span>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="text-xs font-bold text-[#0E1D61] hover:underline cursor-pointer flex items-center gap-1"
            >
              <span>Open Full App</span>
              <span>&rarr;</span>
            </button>
          </div>

          {/* Mini Dashboard Preview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-4 rounded-2xl bg-[#E8E0D2]/50 border border-[#B89A5A]/35 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#0E1D61]/70 block">
                Total Products
              </span>
              <div className="text-2xl font-black text-[#0E1D61] font-mono mt-1">248</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#E8E0D2]/50 border border-[#B89A5A]/35 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#0E1D61]/70 block">
                Active Suppliers
              </span>
              <div className="text-2xl font-black text-[#B89A5A] font-mono mt-1">18</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#E8E0D2]/50 border border-[#B89A5A]/35 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#0E1D61]/70 block">
                Low Stock Alerts
              </span>
              <div className="text-2xl font-black text-amber-600 font-mono mt-1">12</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#E8E0D2]/50 border border-[#B89A5A]/35 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#0E1D61]/70 block">
                ATP Reserved Orders
              </span>
              <div className="text-2xl font-black text-emerald-700 font-mono mt-1">42</div>
            </div>
          </div>

          <div className="bg-[#0E1D61]/10 border border-[#B89A5A]/40 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-[#0E1D61] font-semibold text-center sm:text-left">
              ⚡ Multi-Facility Warehouse Intelligence with Pessimistic Locking & Immutable Ledgers
            </span>
            <button
              onClick={() => navigate('/sales-orders')}
              className="px-3.5 py-1.5 bg-[#0E1D61] text-[#E8E0D2] font-bold rounded-xl hover:bg-[#162C8C] transition-colors cursor-pointer shrink-0"
            >
              Explore Sales & ATP &rarr;
            </button>
          </div>
        </div>

        {/* --- CORE FEATURES GRID --- */}
        <div id="features" className="space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E1D61] font-display">
              Built for High-Throughput Fulfillment
            </h2>
            <p className="text-xs sm:text-sm text-[#0E1D61]/70 max-w-xl mx-auto">
              Everything you need to orchestrate supply chains, warehouse bins, purchase intake, and sales reservations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#F4EFE6]/95 border border-[#B89A5A]/35 p-6 rounded-3xl shadow-xs backdrop-blur-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#0E1D61]/15 text-[#0E1D61] border border-[#B89A5A]/40 flex items-center justify-center text-xl">
                ⚡
              </div>
              <h3 className="font-bold text-base text-[#0E1D61]">Real-Time Inbound & Outbound</h3>
              <p className="text-xs text-[#0E1D61]/70 leading-relaxed">
                Receive Purchase Orders with 3-way matching goods receipts and dispatch customer Sales Orders with atomic ATP balance updates.
              </p>
            </div>

            <div className="bg-[#F4EFE6]/95 border border-[#B89A5A]/35 p-6 rounded-3xl shadow-xs backdrop-blur-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center text-xl">
                ⚠️
              </div>
              <h3 className="font-bold text-base text-[#0E1D61]">Automated Safety Thresholds</h3>
              <p className="text-xs text-[#0E1D61]/70 leading-relaxed">
                Dynamic reorder points trigger alerts before stockouts occur, pre-populating vendor replenishment purchase orders with one click.
              </p>
            </div>

            <div className="bg-[#F4EFE6]/95 border border-[#B89A5A]/35 p-6 rounded-3xl shadow-xs backdrop-blur-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#B89A5A]/20 text-[#0E1D61] border border-[#B89A5A]/50 flex items-center justify-center text-xl">
                🛡️
              </div>
              <h3 className="font-bold text-base text-[#0E1D61]">Immutable Audit Compliance</h3>
              <p className="text-xs text-[#0E1D61]/70 leading-relaxed">
                Every stock transaction, transfer, price adjustment, and order state change is preserved in an append-only PostgreSQL ledger.
              </p>
            </div>
          </div>
        </div>

        {/* --- PRICING TIERS --- */}
        <div id="pricing" className="space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E1D61] font-display">
              Transparent, Scalable Pricing
            </h2>
            <p className="text-xs sm:text-sm text-[#0E1D61]/70">
              Pick a plan suited for your warehouse distribution scale.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Starter */}
            <div className="bg-[#F4EFE6]/95 border border-[#B89A5A]/35 p-8 rounded-3xl space-y-6 shadow-xs">
              <div>
                <h3 className="font-bold text-base text-[#0E1D61]">Starter</h3>
                <p className="text-xs text-[#0E1D61]/70 mt-1">For boutique merchants & single facilities</p>
              </div>
              <div className="text-3xl font-black text-[#0E1D61] font-mono">
                $49 <span className="text-xs font-normal text-[#0E1D61]/70">/ mo</span>
              </div>
              <ul className="space-y-2.5 text-xs text-[#0E1D61]/80">
                <li>✓ Up to 500 SKUs</li>
                <li>✓ Single warehouse node</li>
                <li>✓ Email low-stock alerts</li>
                <li>✓ Standard CSV export</li>
              </ul>
              <button
                onClick={() => navigate('/register')}
                className="w-full text-center py-2.5 rounded-xl border border-[#B89A5A]/40 hover:bg-[#E8E0D2] font-bold text-xs text-[#0E1D61] transition-colors cursor-pointer"
              >
                Get Started
              </button>
            </div>

            {/* Pro */}
            <div className="bg-[#FAF8F5] border-2 border-[#B89A5A] p-8 rounded-3xl space-y-6 relative shadow-xl shadow-[#0E1D61]/20">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#0E1D61] text-[#E8E0D2] text-[10px] font-extrabold rounded-full uppercase tracking-wider border border-[#B89A5A]">
                Most Popular
              </div>
              <div>
                <h3 className="font-bold text-base text-[#0E1D61]">Professional</h3>
                <p className="text-xs text-[#0E1D61]/70 mt-1">For growing fulfillment centers</p>
              </div>
              <div className="text-3xl font-black text-[#0E1D61] font-mono">
                $149 <span className="text-xs font-normal text-[#0E1D61]/70">/ mo</span>
              </div>
              <ul className="space-y-2.5 text-xs text-[#0E1D61]/80">
                <li>✓ Unlimited SKUs</li>
                <li>✓ Multi-warehouse support & transfers</li>
                <li>✓ Automated supplier PO dispatch</li>
                <li>✓ Sales Orders & ATP reservation engine</li>
                <li>✓ Full immutable audit logs</li>
              </ul>
              <button
                onClick={() => navigate('/register')}
                className="w-full text-center py-2.5 rounded-xl btn-gold-shimmer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] bg-[#0E1D61] hover:bg-[#162C8C] text-[#E8E0D2] border border-[#B89A5A] font-bold text-xs shadow-md shadow-[#0E1D61]/30 cursor-pointer"
              >
                Start 14-Day Free Trial
              </button>
            </div>

            {/* Enterprise */}
            <div className="bg-[#F4EFE6]/95 border border-[#B89A5A]/35 p-8 rounded-3xl space-y-6 shadow-xs">
              <div>
                <h3 className="font-bold text-base text-[#0E1D61]">Enterprise</h3>
                <p className="text-xs text-[#0E1D61]/70 mt-1">For national distributor networks</p>
              </div>
              <div className="text-3xl font-black text-[#0E1D61] font-mono">
                $499 <span className="text-xs font-normal text-[#0E1D61]/70">/ mo</span>
              </div>
              <ul className="space-y-2.5 text-xs text-[#0E1D61]/80">
                <li>✓ Custom ERP & EDI integrations</li>
                <li>✓ Dedicated account manager</li>
                <li>✓ 99.99% uptime SLA</li>
                <li>✓ Custom compliance export formats</li>
              </ul>
              <button
                onClick={() => navigate('/register')}
                className="w-full text-center py-2.5 rounded-xl border border-[#B89A5A]/40 hover:bg-[#E8E0D2] font-bold text-xs text-[#0E1D61] transition-colors cursor-pointer"
              >
                Contact Sales
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* --- FOOTER --- */}
      <footer className="border-t border-[#B89A5A]/35 py-10 bg-[#FAF8F5]/80 text-xs text-[#0E1D61]/70">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#0E1D61]">StockPilot</span> • Cartographic Field Notes Inventory Intelligence
          </div>
          <div>&copy; 2026 StockPilot Inc. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
