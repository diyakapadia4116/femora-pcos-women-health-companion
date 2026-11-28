import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useDialogA11y } from '../hooks/useDialogA11y';

export default function Sheet({
  isOpen,
  onClose,
  titleId,
  title,
  subtitle,
  closeLabel = 'Close dialog',
  preventClose = false,
  footer,
  maxWidth = 'sm:max-w-lg',
  children,
}) {
  const panelRef = useRef(null);
  const backdropRef = useRef(null);
  const closeBtnRef = useRef(null);
  const dragRef = useRef({ active: false, pointerId: null, startY: 0, startTime: 0, dy: 0 });
  const rafRef = useRef(null);

  useDialogA11y({
    isOpen,
    onClose,
    containerRef: panelRef,
    disabled: preventClose,
  });

  useEffect(() => () => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
  }, []);

  if (!isOpen) return null;

  const resetDrag = () => {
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
    if (preventClose || window.innerWidth >= 640 || e.button > 0) return;
    if (e.target.closest('button, input, select, textarea, a')) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startTime: performance.now(),
      dy: 0,
    };
    if (panelRef.current) panelRef.current.style.transition = 'none';
    if (backdropRef.current) backdropRef.current.style.transition = 'none';
  };

  const handlePointerMove = (e) => {
    const state = dragRef.current;
    if (!state.active || e.pointerId !== state.pointerId) return;
    const dy = Math.max(0, e.clientY - state.startY);
    state.dy = dy;

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      if (panelRef.current) {
        panelRef.current.style.transform = `translateY(${dy}px)`;
      }
      if (backdropRef.current && panelRef.current) {
        const h = panelRef.current.offsetHeight || 400;
        backdropRef.current.style.opacity = String(Math.max(0.15, 1 - dy / h));
      }
    });
  };

  const handlePointerUp = (e) => {
    const state = dragRef.current;
    if (!state.active || e.pointerId !== state.pointerId) return;
    const dy = state.dy;
    const elapsed = Math.max(1, performance.now() - state.startTime);
    const velocity = dy / elapsed;
    dragRef.current.active = false;
    resetDrag();

    if ((dy > 80 || velocity > 0.5) && !preventClose) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      {/* Backdrop */}
      <button
        ref={backdropRef}
        data-dialog-backdrop="true"
        type="button"
        tabIndex={-1}
        aria-label={closeLabel}
        onClick={() => {
          if (!preventClose) onClose();
        }}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
      />

      {/* Responsive Bottom Sheet (mobile) / Centered Dialog (sm+) */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative z-10 flex flex-col w-full ${maxWidth} max-h-[92dvh] sm:max-h-[88dvh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 overflow-hidden outline-none animate-slideUp sm:animate-fadeIn`}
      >
        {/* Drag handle & Sticky Header */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          className="shrink-0 bg-white border-b border-slate-100 px-5 sm:px-7 pt-2 sm:pt-6 pb-4"
        >
          <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3 sm:hidden" aria-hidden="true" />
          <div className="flex justify-between items-center gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-bold text-slate-800 truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              disabled={preventClose}
              aria-label={closeLabel}
              className="femora-btn-icon rounded-full shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Single Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain [overflow-anchor:auto] px-5 sm:px-7 py-5">
          {children}
        </div>

        {/* Sticky Footer */}
        {footer && (
          <div className="shrink-0 border-t border-slate-100 bg-white px-5 sm:px-7 py-3 pb-[max(0.75rem,var(--safe-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
