import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hasAttribute('disabled') || el.closest('[inert]')) return false;
    const style = window.getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') return false;
    return el.getClientRects().length > 0;
  });
}

function lockDocumentScroll() {
  const html = document.documentElement;
  const count = Number(html.dataset.scrollLockCount || '0');
  if (count === 0) {
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    html.dataset.prevOverflow = html.style.overflow || '';
    html.dataset.prevPaddingRight = html.style.paddingRight || '';
    html.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      html.style.paddingRight = `${scrollbarWidth}px`;
    }
  }
  html.dataset.scrollLockCount = String(count + 1);
}

function unlockDocumentScroll() {
  const html = document.documentElement;
  const count = Math.max(0, Number(html.dataset.scrollLockCount || '0') - 1);
  if (count === 0) {
    html.style.overflow = html.dataset.prevOverflow || '';
    html.style.paddingRight = html.dataset.prevPaddingRight || '';
    delete html.dataset.scrollLockCount;
    delete html.dataset.prevOverflow;
    delete html.dataset.prevPaddingRight;
  } else {
    html.dataset.scrollLockCount = String(count);
  }
}

export function useDialogA11y({ isOpen, onClose, containerRef, openerRef, initialFocusRef, disabled = false }) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;

    const container = containerRef?.current;
    const restoreTarget = openerRef?.current || document.activeElement;
    lockDocumentScroll();

    // Mark background siblings inert while dialog is open (leave toast region interactive)
    const inertRestorers = [];
    const dialogRoot = container?.closest('[role="dialog"]') || container;
    if (dialogRoot && 'inert' in HTMLElement.prototype) {
      let node = dialogRoot;
      while (node && node.parentElement && node.id !== 'root') {
        for (const sibling of Array.from(node.parentElement.children)) {
          if (sibling !== node && !sibling.hasAttribute('data-toast-region') && !sibling.inert) {
            sibling.inert = true;
            inertRestorers.push(() => {
              sibling.inert = false;
            });
          }
        }
        if (node.parentElement.id === 'root') break;
        node = node.parentElement;
      }
    }

    const rafId = window.requestAnimationFrame(() => {
      if (!container) return;
      if (initialFocusRef?.current && container.contains(initialFocusRef.current)) {
        initialFocusRef.current.focus({ preventScroll: true });
        return;
      }
      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '-1');
        container.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (disabled) return;
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key === 'Tab' && container) {
        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (!container.contains(active)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus({ preventScroll: true });
        } else if (event.shiftKey && active === first) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown, true);
      inertRestorers.forEach((restore) => restore());
      unlockDocumentScroll();
      if (restoreTarget && typeof restoreTarget.focus === 'function' && restoreTarget.isConnected) {
        window.requestAnimationFrame(() => {
          restoreTarget.focus({ preventScroll: true });
        });
      }
    };
  }, [isOpen, containerRef, openerRef, initialFocusRef, disabled]);
}
