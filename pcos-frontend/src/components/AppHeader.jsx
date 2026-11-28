import React, { useState, useRef, useEffect } from 'react';
import { Bell, Plus, Menu, CalendarDays, Activity, ShieldAlert } from 'lucide-react';
import Logo from './Logo';

const ROUTE_TITLES = {
  dashboard: 'Dashboard',
  cycle: 'Cycle Tracker',
  symptoms: 'Symptom Tracker',
  lifestyle: 'Lifestyle Tracker',
  analytics: 'Analytics',
  risk: 'Risk Assessment',
  personalized: 'Personalized Path',
  reports: 'Doctor Reports',
  profile: 'Profile',
};

export default function AppHeader({
  user,
  currentRoute,
  setCurrentRoute,
  isDrawerOpen = false,
  onOpenQuickLog,
  onOpenMobileMenu
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const bellBtnRef = useRef(null);

  useEffect(() => {
    setNotifOpen(false);
  }, [currentRoute]);

  useEffect(() => {
    if (!notifOpen) return undefined;
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setNotifOpen(false);
        bellBtnRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  const pageTitle = ROUTE_TITLES[currentRoute] || 'Dashboard';

  return (
    <header className="bg-white border-b border-slate-200 pt-safe sticky top-0 z-30 shadow-xs no-print">
      <div className="h-[var(--header-h)] pl-[max(0.75rem,var(--safe-left))] pr-[max(0.75rem,var(--safe-right))] sm:px-6 lg:px-8 flex items-center justify-between gap-2">
        {/* Left: Mobile/Tablet Menu & Context Title */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            aria-expanded={isDrawerOpen}
            aria-controls="app-drawer"
            aria-haspopup="dialog"
            className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Logo size="sm" className="hidden sm:block lg:hidden border border-slate-200" />
            <span className="text-sm sm:text-base font-bold text-slate-800 truncate min-w-0">
              {pageTitle}
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Quick Log Button */}
          <button
            type="button"
            onClick={onOpenQuickLog}
            aria-label="Log daily health stats"
            className="femora-btn-primary femora-btn-sm px-3.5 sm:px-4 shadow-xs"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Log</span>
            <span className="hidden sm:inline">Log Daily Stats</span>
          </button>

          {/* Notifications / Reminders Popover */}
          <div className="relative" ref={notifRef}>
            <button
              ref={bellBtnRef}
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Open health reminders"
              aria-expanded={notifOpen}
              aria-haspopup="true"
              aria-controls="header-notif-popover"
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-500 hover:text-teal-700 hover:bg-slate-100 transition-colors"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              <span className="sr-only">3 quick tracking shortcuts available</span>
              <span className="w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white absolute top-2.5 right-2.5" aria-hidden="true" />
            </button>

            {notifOpen && (
              <div
                id="header-notif-popover"
                role="region"
                aria-label="Quick reminders and actions"
                className="fixed inset-x-3 top-[calc(var(--header-h)+var(--safe-top)+0.5rem)] max-h-[70dvh] overflow-y-auto overscroll-contain sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-4 space-y-3 z-[55] animate-fadeIn"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Tracking Shortcuts
                  </h3>
                  <span className="text-[11px] font-medium text-teal-700">Femora</span>
                </div>
                <div className="space-y-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onOpenQuickLog();
                    }}
                    className="w-full min-h-[44px] p-2.5 rounded-xl bg-teal-50/70 hover:bg-teal-50 text-left flex items-center gap-3 transition-colors"
                  >
                    <Activity className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800">Daily Check-in</div>
                      <div className="text-[11px] text-slate-500">Record today&apos;s symptoms, sleep, and water</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      if (setCurrentRoute) setCurrentRoute('cycle');
                    }}
                    className="w-full min-h-[44px] p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-left flex items-center gap-3 transition-colors"
                  >
                    <CalendarDays className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800">Cycle Calendar</div>
                      <div className="text-[11px] text-slate-500">Review period history &amp; estimated windows</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      if (setCurrentRoute) setCurrentRoute('risk');
                    }}
                    className="w-full min-h-[44px] p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-left flex items-center gap-3 transition-colors"
                  >
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800">PCOS Risk Check</div>
                      <div className="text-[11px] text-slate-500">Update informational Rotterdam assessment</div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Avatar & Profile shortcut (sm+ on phones it moves to drawer) */}
          <button
            type="button"
            onClick={() => setCurrentRoute && setCurrentRoute('profile')}
            aria-label="Go to user profile"
            className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-slate-200 min-h-[44px] rounded-r-full hover:opacity-85 transition-opacity"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-teal-700 to-teal-600 text-white font-bold flex items-center justify-center text-xs shadow-sm ring-2 ring-teal-700/20 tracking-wider shrink-0">
              {user?.full_name
                ? user.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
                : 'U'}
            </div>
            <div className="hidden md:block text-left max-w-[140px]">
              <p className="text-sm font-semibold text-slate-800 leading-none truncate">
                {user?.full_name || 'User'}
              </p>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
