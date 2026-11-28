import { useEffect, useRef } from 'react';

export function useScrollTop(containerRef, route, titleMap = {}) {
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const label = titleMap[route];
    document.title = label ? `${label} · femora` : 'femora | your cycle, your rhythm';

    if (window.scrollTo) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (containerRef?.current) {
      containerRef.current.scrollTop = 0;
      if (containerRef.current.scrollTo) {
        containerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      }
    }

    if (hasMountedRef.current) {
      const mainEl = document.getElementById('main-content');
      if (mainEl && typeof mainEl.focus === 'function') {
        mainEl.focus({ preventScroll: true });
      }
    } else {
      hasMountedRef.current = true;
    }
  }, [containerRef, route, titleMap]);
}
