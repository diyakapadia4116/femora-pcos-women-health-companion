import { useEffect } from 'react';

const TEXT_INPUT_TYPES = new Set([
  'text', 'email', 'password', 'search', 'tel', 'url', 'number', 'date', 'time', 'datetime-local'
]);

function isKeyboardField(el) {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    return TEXT_INPUT_TYPES.has(type);
  }
  return false;
}

export function useKeyboardOpen(enabled = true) {
  useEffect(() => {
    if (!enabled) {
      delete document.documentElement.dataset.kbd;
      return undefined;
    }

    const syncState = () => {
      const isCompact = window.innerWidth < 1024;
      const activeIsField = isKeyboardField(document.activeElement);
      const vv = window.visualViewport;
      const viewportShrank = vv ? vv.height < window.innerHeight * 0.78 : false;

      if (isCompact && (activeIsField || viewportShrank)) {
        document.documentElement.dataset.kbd = '1';
      } else {
        delete document.documentElement.dataset.kbd;
      }
    };

    const handleFocusIn = () => syncState();
    const handleFocusOut = () => {
      window.setTimeout(syncState, 60);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    window.addEventListener('resize', syncState);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncState);
    }

    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      window.removeEventListener('resize', syncState);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', syncState);
      }
      delete document.documentElement.dataset.kbd;
    };
  }, [enabled]);
}
