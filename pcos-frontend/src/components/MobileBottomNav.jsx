import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Activity,
  Heart,
  Menu
} from 'lucide-react';

export default function MobileBottomNav({ currentRoute, setCurrentRoute, onOpenDrawer }) {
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
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)] no-print"
    >
      <div className="grid grid-cols-5 h-16 px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = currentRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentRoute(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-xl transition-colors ${
                isActive
                  ? 'text-teal-700 font-bold'
                  : 'text-slate-500 hover:text-teal-700 font-medium'
              }`}
            >
              <span
                className={`p-1 rounded-lg transition-colors ${
                  isActive ? 'bg-teal-50 text-teal-700' : ''
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="text-[11px] leading-tight truncate max-w-full px-1">
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open more modules menu"
          aria-expanded={false}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-xl transition-colors ${
            isMoreActive
              ? 'text-teal-700 font-bold'
              : 'text-slate-500 hover:text-teal-700 font-medium'
          }`}
        >
          <span
            className={`p-1 rounded-lg transition-colors ${
              isMoreActive ? 'bg-teal-50 text-teal-700' : ''
            }`}
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="text-[11px] leading-tight">More</span>
        </button>
      </div>
    </nav>
  );
}
