import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Activity,
  Heart,
  Menu
} from 'lucide-react';

export default function MobileBottomNav({ currentRoute, setCurrentRoute, isDrawerOpen = false, onOpenDrawer }) {
  const secondaryRoutes = ['analytics', 'risk', 'personalized', 'reports', 'profile'];
  const isMoreActive = secondaryRoutes.includes(currentRoute);

  const items = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'cycle', label: 'Cycle', icon: CalendarDays },
    { id: 'symptoms', label: 'Symptoms', icon: Activity },
    { id: 'lifestyle', label: 'Lifestyle', icon: Heart },
  ];

  return (
    <nav
      aria-label="Mobile primary navigation"
      className="bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] pb-safe transition-transform duration-200 no-print"
    >
      <div className="grid grid-cols-5 h-[var(--bottom-nav-h)] max-w-md mx-auto pl-[max(0.25rem,var(--safe-left))] pr-[max(0.25rem,var(--safe-right))]">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = currentRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentRoute(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-xl transition-colors ${
                isActive
                  ? 'text-teal-700 font-bold'
                  : 'text-slate-500 hover:text-teal-700 font-medium'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 w-6 h-0.5 rounded-full bg-teal-700" aria-hidden="true" />
              )}
              <span
                className={`p-1 rounded-lg transition-colors ${
                  isActive ? 'bg-teal-50 text-teal-700' : ''
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="bottom-nav-label text-[11px] leading-tight truncate max-w-full px-1">
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open more modules menu"
          aria-expanded={isDrawerOpen}
          aria-controls="app-drawer"
          aria-haspopup="dialog"
          className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-xl transition-colors ${
            isMoreActive
              ? 'text-teal-700 font-bold'
              : 'text-slate-500 hover:text-teal-700 font-medium'
          }`}
        >
          {isMoreActive && (
            <span className="absolute top-0 w-6 h-0.5 rounded-full bg-teal-700" aria-hidden="true" />
          )}
          <span
            className={`p-1 rounded-lg transition-colors ${
              isMoreActive ? 'bg-teal-50 text-teal-700' : ''
            }`}
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="bottom-nav-label text-[11px] leading-tight">More</span>
        </button>
      </div>
    </nav>
  );
}
