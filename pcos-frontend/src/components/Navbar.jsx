import React, { useState, useEffect, useRef } from 'react';
import { Activity, Menu, X } from 'lucide-react';
import Logo from './Logo';
import { useMediaQuery } from '../hooks/useMediaQuery';

export default function Navbar({ currentRoute, setCurrentRoute, user, onLogout }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const panelWrapperRef = useRef(null);
  const isMdUp = useMediaQuery('(min-width: 768px)');

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentRoute]);

  useEffect(() => {
    if (isMdUp && mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }, [isMdUp, mobileMenuOpen]);

  useEffect(() => {
    if (panelWrapperRef.current && 'inert' in HTMLElement.prototype) {
      panelWrapperRef.current.inert = !mobileMenuOpen;
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };

    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMobileMenuOpen(false);
        toggleBtnRef.current?.focus({ preventScroll: true });
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [mobileMenuOpen]);

  const navigate = (route) => {
    setCurrentRoute(route);
    setMobileMenuOpen(false);
  };

  return (
    <nav
      ref={navRef}
      aria-label="Public site navigation"
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-xs pt-safe relative"
    >
      <div className="max-w-7xl mx-auto pl-[max(1rem,var(--safe-left))] pr-[max(1rem,var(--safe-right))] sm:px-6 lg:px-8">
        <div className="flex justify-between h-[var(--nav-h)] items-center gap-2">
          {/* Logo & Brand */}
          <button
            type="button"
            onClick={() => navigate(user ? 'dashboard' : 'landing')}
            className="flex items-center gap-3 cursor-pointer group text-left min-h-[44px] min-w-0"
          >
            <Logo size="xl" className="shadow-xs border border-slate-200 group-hover:scale-105 transition-transform" />
            <div className="min-w-0">
              <span className="text-xl sm:text-2xl font-extrabold text-teal-800 tracking-tight flex items-center gap-1.5">
                femora.
              </span>
              <p className="hidden min-[360px]:block text-[11px] font-semibold text-slate-500 lowercase tracking-wide truncate">
                your cycle, your rhythm
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className={`min-h-[44px] px-2 text-sm font-medium transition-colors ${
                currentRoute === 'landing' ? 'text-teal-700 font-semibold' : 'text-slate-600 hover:text-teal-700'
              }`}
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => navigate('about')}
              className={`min-h-[44px] px-2 text-sm font-medium transition-colors ${
                currentRoute === 'about' ? 'text-teal-700 font-semibold' : 'text-slate-600 hover:text-teal-700'
              }`}
            >
              About Platform
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className={`min-h-[44px] px-2 text-sm font-medium transition-colors ${
                currentRoute === 'contact' ? 'text-teal-700 font-semibold' : 'text-slate-600 hover:text-teal-700'
              }`}
            >
              Contact Us
            </button>
          </div>

          {/* Action CTA Buttons */}
          <div className="hidden md:flex items-center space-x-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="femora-btn-primary shadow-sm"
                >
                  <Activity className="w-4 h-4" aria-hidden="true" />
                  <span>Go to Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="femora-btn-ghost femora-btn-sm px-3 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                >
                  Log out
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="femora-btn-ghost text-slate-700 px-4"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => navigate('signup')}
                  className="femora-btn-primary px-6 hover:shadow-teal-700/20"
                >
                  Join Now
                </button>
              </>
            )}
          </div>

          {/* Mobile compact CTA (>= 400px) + hamburger menu */}
          <div className="md:hidden flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate(user ? 'dashboard' : 'signup')}
              className="hidden min-[400px]:inline-flex md:hidden femora-btn-primary femora-btn-sm px-3.5 shadow-sm"
            >
              <span>{user ? 'Dashboard' : 'Join Now'}</span>
            </button>

            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-menu"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown (absolute overlay, smooth height transition, never shifts page) */}
      <div
        ref={panelWrapperRef}
        id="public-mobile-menu"
        aria-hidden={!mobileMenuOpen}
        className={`md:hidden absolute inset-x-0 top-full z-40 grid transition-[grid-template-rows,opacity,visibility] duration-200 ease-out ${
          mobileMenuOpen ? 'grid-rows-[1fr] opacity-100 visible' : 'grid-rows-[0fr] opacity-0 invisible pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          <div className="bg-white border-b border-slate-200 px-4 pt-2 pb-[max(1.5rem,var(--safe-bottom))] space-y-2 shadow-lg max-h-[calc(100dvh-var(--nav-h)-var(--safe-top))] overflow-y-auto overscroll-contain">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl text-sm font-medium ${
                currentRoute === 'landing' ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:text-teal-700'
              }`}
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => navigate('about')}
              className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl text-sm font-medium ${
                currentRoute === 'about' ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:text-teal-700'
              }`}
            >
              About Platform
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl text-sm font-medium ${
                currentRoute === 'contact' ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:text-teal-700'
              }`}
            >
              Contact Us
            </button>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('dashboard')}
                    className="femora-btn-primary femora-btn-block femora-btn-sm rounded-xl"
                  >
                    Go to Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMobileMenuOpen(false); onLogout(); }}
                    className="femora-btn-danger femora-btn-block femora-btn-sm rounded-xl"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="femora-btn-secondary femora-btn-block femora-btn-sm rounded-xl"
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('signup')}
                    className="femora-btn-primary femora-btn-block femora-btn-sm rounded-xl"
                  >
                    Join Now
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
