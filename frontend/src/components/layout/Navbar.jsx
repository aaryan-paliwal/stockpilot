import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../common/BrandLogo';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isLandingPage = location.pathname === '/';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { token } = useAuth();

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md border-b border-[#B89A5A]/30 bg-[#E8E0D2]/90">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Logo */}
        <div
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => navigate('/')}
        >
          <BrandLogo className="w-10 h-10" />
          <div>
            <span className="text-xl font-display font-black tracking-tight block text-[#0E1D61] font-atlas">
              StockPilot
            </span>
            <span className="text-[9px] text-[#B89A5A] font-mono tracking-[0.15em] uppercase block -mt-1 font-bold">
              Atlas Edition
            </span>
          </div>
        </div>

        {/* Navigation Links - Only on Landing Page */}
        {isLandingPage && (
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-xs font-bold text-[#0E1D61]/70 uppercase tracking-wider">
            <a href="#features" className="hover:text-[#0E1D61] transition-colors">Features</a>
            <a href="#process" className="hover:text-[#0E1D61] transition-colors">How It Works</a>
            <a href="#preview" className="hover:text-[#0E1D61] transition-colors">System</a>
            <a href="#pricing" className="hover:text-[#0E1D61] transition-colors">Pricing</a>
            <a href="#contact" className="hover:text-[#0E1D61] transition-colors">Contact</a>
          </nav>
        )}

        {/* Action Buttons - Desktop only */}
        <div className="hidden lg:flex items-center gap-3">
          {token ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2 bg-[#0E1D61] text-[#E8E0D2] border border-[#B89A5A] btn-gold-shimmer px-5 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-[#0E1D61]/25 hover:bg-[#070F35] transition-all cursor-pointer"
            >
              <span>Dashboard</span>
              <span className="text-sm font-black">&rarr;</span>
            </button>
          ) : (
            <>
              {/* Sign In */}
              <button
                onClick={() => navigate('/login')}
                className="border border-[#B89A5A]/50 bg-[#FAF8F5] px-4 py-2.5 text-xs font-bold rounded-xl hover:bg-[#E8E0D2] transition-all cursor-pointer text-[#0E1D61]"
              >
                Sign In
              </button>
              {/* Get Started */}
              <button
                onClick={() => navigate('/register')}
                className="flex items-center gap-2 bg-[#0E1D61] text-[#E8E0D2] border border-[#B89A5A] btn-gold-shimmer px-5 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-[#0E1D61]/25 hover:bg-[#070F35] transition-all cursor-pointer"
              >
                <span>Get Started</span>
                <span className="text-sm font-black">&rarr;</span>
              </button>
            </>
          )}
        </div>

        {/* Hamburger Menu Toggle Button - Mobile & Tablet */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 rounded-xl text-[#0E1D61]/70 hover:text-[#0E1D61] hover:bg-[#B89A5A]/15 transition-colors cursor-pointer"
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

      {/* Mobile sliding Menu Drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-full max-w-sm bg-[#F4EFE6] border-r-2 border-[#B89A5A]/40 p-6 shadow-2xl transition-transform duration-300 lg:hidden flex flex-col justify-between ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#B89A5A]/30 pb-5">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="w-8 h-8" />
              <div>
                <span className="font-display font-black text-sm text-[#0E1D61] tracking-tight block leading-none font-atlas">
                  StockPilot
                </span>
                <span className="text-[8px] text-[#B89A5A] font-mono tracking-wider uppercase block mt-0.5 font-bold">
                  Atlas Edition
                </span>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 hover:bg-[#E8E0D2] rounded-lg text-[#0E1D61]/70 hover:text-[#0E1D61] cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Navigation Links for Mobile */}
          <nav className="flex flex-col gap-2 text-xs font-bold uppercase tracking-wider text-[#0E1D61]/75">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#0E1D61] transition-colors py-2 border-b border-[#B89A5A]/20"
            >
              Features
            </a>
            <a
              href="#process"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#0E1D61] transition-colors py-2 border-b border-[#B89A5A]/20"
            >
              How It Works
            </a>
            <a
              href="#preview"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#0E1D61] transition-colors py-2 border-b border-[#B89A5A]/20"
            >
              System
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#0E1D61] transition-colors py-2 border-b border-[#B89A5A]/20"
            >
              Pricing
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#0E1D61] transition-colors py-2 border-b border-[#B89A5A]/20"
            >
              Contact
            </a>
          </nav>
        </div>

        {/* Action Buttons for Mobile */}
        <div className="flex flex-col gap-3 pt-6 border-t border-[#B89A5A]/30">
          {token ? (
            <button
              onClick={() => {
                navigate('/dashboard');
                setMobileMenuOpen(false);
              }}
              className="w-full py-3 bg-[#0E1D61] text-[#E8E0D2] border border-[#B89A5A] btn-gold-shimmer text-center text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1"
            >
              Dashboard &rarr;
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  navigate('/login');
                  setMobileMenuOpen(false);
                }}
                className="w-full py-3 border border-[#B89A5A]/50 bg-[#FAF8F5] text-center text-xs font-bold rounded-xl hover:bg-[#E8E0D2] transition-all cursor-pointer text-[#0E1D61]"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  navigate('/register');
                  setMobileMenuOpen(false);
                }}
                className="w-full py-3 bg-[#0E1D61] text-[#E8E0D2] border border-[#B89A5A] btn-gold-shimmer text-center text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                Get Started &rarr;
              </button>
            </>
          )}
        </div>
      </div>

      {/* Backdrop overlay for mobile drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#0E1D61]/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </header>
  );
};

export default Navbar;