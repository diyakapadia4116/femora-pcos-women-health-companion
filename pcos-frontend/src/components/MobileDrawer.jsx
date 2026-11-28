import React, { useEffect, useLayoutEffect, useRef } from 'react';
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
import Logo from './Logo';
import { useDialogA11y } from '../hooks/useDialogA11y';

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
  const rootRef = useRef(null);
  const panelRef = useRef(null);
  const backdropRef = useRef(null);
  const closeBtnRef = useRef(null);
  const dragRef = useRef({ active: false, pointerId: null, startX: 0, startY: 0, startTime: 0, dx: 0, lockedAxis: null });
  const rafRef = useRef(null);

  useDialogA11y({
    isOpen,
    onClose,
    containerRef: panelRef,
    initialFocusRef: closeBtnRef,
  });

  useLayoutEffect(() => {
    if (rootRef.current && 'inert' in HTMLElement.prototype) {
      rootRef.current.inert = !isOpen;
    }
  }, [isOpen]);

  useEffect(() => () => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
  }, []);

  const resetDragStyles = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (panelRef.current) {
      panelRef.current.style.transition = '';
      panelRef.current.style.transform = '';
    }
    if (backdropRef.current) {
      backdropRef.current.style.transition = '';
      backdropRef.current.style.opacity = '';
    }
  };

  const handlePointerDown = (e) => {
    if (!isOpen || e.button > 0) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      dx: 0,
      lockedAxis: null,
    };
  };

  const handlePointerMove = (e) => {
    const state = dragRef.current;
    if (!state.active || e.pointerId !== state.pointerId) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (!state.lockedAxis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      state.lockedAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (state.lockedAxis === 'y') {
        state.active = false;
        return;
      }
      if (panelRef.current) panelRef.current.style.transition = 'none';
      if (backdropRef.current) backdropRef.current.style.transition = 'none';
    }

    const clampedDx = Math.min(0, dx);
    state.dx = clampedDx;

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      if (panelRef.current) {
        panelRef.current.style.transform = `translateX(${clampedDx}px)`;
      }
      if (backdropRef.current && panelRef.current) {
        const w = panelRef.current.offsetWidth || 288;
        const progress = Math.max(0, 1 + clampedDx / w);
        backdropRef.current.style.opacity = String(progress);
      }
    });
  };

  const handlePointerUp = (e) => {
    const state = dragRef.current;
    if (!state.active || e.pointerId !== state.pointerId) return;
    const dx = state.dx;
    const elapsed = Math.max(1, performance.now() - state.startTime);
    const velocity = -dx / elapsed;
    dragRef.current.active = false;
    resetDragStyles();

    if (dx < -60 || velocity > 0.5) {
      onClose();
    }
  };

  const handleSelect = (routeId) => {
    setCurrentRoute(routeId);
    onClose();
  };

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : 'U';

  return (
    <div
      ref={rootRef}
      id="app-drawer"
      data-state={isOpen ? 'open' : 'closed'}
      role="dialog"
      aria-modal="true"
      aria-hidden={!isOpen}
      aria-label="Application navigation drawer"
      className={`fixed inset-0 z-50 lg:hidden flex no-print ${
        isOpen ? 'visible' : 'invisible pointer-events-none transition-[visibility] duration-200'
      }`}
    >
      {/* Backdrop */}
      <button
        ref={backdropRef}
        data-dialog-backdrop="true"
        type="button"
        tabIndex={-1}
        aria-label="Close navigation menu"
        onClick={onClose}
        className={`fixed inset-0 bg-slate-900/45 backdrop-blur-sm transition-opacity duration-250 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Drawer Panel */}
      <aside
        ref={panelRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'pan-y' }}
        className={`relative z-10 w-[min(20rem,85vw)] bg-white h-app pt-safe pb-safe pl-[var(--safe-left)] shadow-2xl border-r border-slate-200 flex flex-col justify-between overflow-y-auto overscroll-contain transition-transform duration-250 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="p-4 flex items-center justify-between border-b border-slate-100">
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="flex items-center gap-3 text-left min-h-[44px] min-w-0"
            >
              <Logo size="md" className="border border-slate-200" />
              <div className="min-w-0">
                <div className="font-bold text-teal-800 text-lg leading-tight tracking-tight">
                  femora.
                </div>
                <div className="text-[11px] font-semibold text-slate-500">
                  your cycle, your rhythm
                </div>
              </div>
            </button>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="femora-btn-icon text-slate-500 hover:text-slate-800 shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Mobile <sm Profile shortcut (since avatar hides in <sm header to save space) */}
          {user && (
            <div className="sm:hidden px-4 pt-3">
              <button
                type="button"
                onClick={() => handleSelect('profile')}
                className="w-full min-h-[44px] p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3 text-left hover:bg-teal-50/50 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-teal-700 to-teal-600 text-white font-bold flex items-center justify-center text-xs shadow-sm shrink-0">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-800 truncate">{user.full_name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                </div>
              </button>
            </div>
          )}

          {/* Quick Log inside Drawer */}
          <div className="px-4 pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenQuickLog) onOpenQuickLog();
              }}
              className="femora-btn-primary femora-btn-block femora-btn-sm rounded-2xl px-4 shadow-sm"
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
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold border-l-4 border-teal-700 shadow-xs'
                      : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-3">
          {user && (
            <div className="hidden sm:block px-2 min-w-0">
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
            className="femora-btn-danger femora-btn-block rounded-xl justify-start px-3.5"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
