import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Activity,
  Heart,
  TrendingUp,
  ShieldAlert,
  Sparkles,
  FileText,
  User,
  LogOut,
  X,
  Plus
} from 'lucide-react';

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'cycle', label: 'Cycle Tracker', icon: CalendarDays },
  { id: 'symptoms', label: 'Symptoms', icon: Activity },
  { id: 'lifestyle', label: 'Lifestyle', icon: Heart },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
  { id: 'risk', label: 'Risk Prediction', icon: ShieldAlert },
  { id: 'personalized', label: 'Personalized Path', icon: Sparkles },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function MobileDrawer({ isOpen, onClose, currentRoute, setCurrentRoute, onLogout, onOpenQuickLog, user }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (routeId) => {
    setCurrentRoute(routeId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Application navigation drawer"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close navigation menu"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full shadow-2xl border-r border-slate-200 flex flex-col justify-between overflow-y-auto animate-fadeIn">
        <div>
          <div className="p-4 flex items-center justify-between border-b border-slate-100">
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="flex items-center gap-3 text-left min-h-[44px]"
            >
              <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 shrink-0">
                <img src="/logo.jpg" alt="femora logo" className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="font-bold text-teal-800 text-lg leading-tight tracking-tight">
                  femora.
                </div>
                <div className="text-[10px] font-semibold text-slate-500">
                  your cycle, your rhythm
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Quick Log inside Drawer */}
          <div className="px-4 pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenQuickLog) onOpenQuickLog();
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Log Daily Health Stats</span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav aria-label="All modules navigation" className="p-4 space-y-1">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = currentRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold border-l-4 border-teal-700 shadow-xs'
                      : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-3">
          {user && (
            <div className="px-2">
              <p className="text-xs font-bold text-slate-800 truncate">{user.full_name}</p>
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-700 bg-rose-50/70 hover:bg-rose-100 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
