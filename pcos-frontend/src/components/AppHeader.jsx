import React, { useState, useRef, useEffect } from 'react';
import { Bell, Plus, Menu, CalendarDays, Activity, ShieldAlert } from 'lucide-react';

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
  onOpenQuickLog,
  onOpenMobileMenu
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  const pageTitle = ROUTE_TITLES[currentRoute] || 'Dashboard';

  return (
    <header className="h-16 sm:h-20 bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs no-print">
      {/* Left: Mobile/Tablet Menu & Context Title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="lg:hidden w-8 h-8 rounded-full overflow-hidden border border-slate-200 shrink-0">
            <img src="/logo.jpg" alt="femora logo" className="w-full h-full object-cover" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 truncate">
            {pageTitle}
          </span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Quick Log Button - accessible across all viewports */}
        <button
          type="button"
          onClick={onOpenQuickLog}
          aria-label="Log daily health stats"
          className="min-h-[44px] flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-all shadow-xs active:scale-95"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">Log</span>
          <span className="hidden sm:inline">Log Daily Stats</span>
        </button>

        {/* Notifications / Reminders Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Open health reminders"
            aria-expanded={notifOpen}
            aria-haspopup="true"
            className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-500 hover:text-teal-700 hover:bg-slate-100 transition-colors"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            <span className="w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white absolute top-2.5 right-2.5" aria-hidden="true" />
          </button>

          {notifOpen && (
            <div
              role="region"
              aria-label="Quick reminders and actions"
              className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-4 space-y-3 z-50 animate-fadeIn"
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
                  <div>
                    <div className="font-bold text-slate-800">Daily Check-in</div>
                    <div className="text-[11px] text-slate-500">Record today's symptoms, sleep, and water</div>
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
                  <div>
                    <div className="font-bold text-slate-800">Cycle Calendar</div>
                    <div className="text-[11px] text-slate-500">Review period history & estimated windows</div>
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
                  <div>
                    <div className="font-bold text-slate-800">PCOS Risk Check</div>
                    <div className="text-[11px] text-slate-500">Update informational Rotterdam assessment</div>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar & Profile shortcut */}
        <button
          type="button"
          onClick={() => setCurrentRoute && setCurrentRoute('profile')}
          aria-label="Go to user profile"
          className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-200 min-h-[44px] rounded-r-full hover:opacity-85 transition-opacity"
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
    </header>
  );
}
