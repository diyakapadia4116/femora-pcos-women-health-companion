import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import App from './App.jsx';
import './index.css';
import { pingBackend } from './services/api.js';

if (import.meta.env.DEV && typeof PerformanceObserver !== 'undefined') {
  try {
    let clsTotal = 0;
    const obs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          clsTotal += entry.value;
          const sources = (entry.sources || []).map((s) => s.node);
          if (entry.value > 0.001) {
            console.debug('[CLS]', entry.value.toFixed(4), 'total:', clsTotal.toFixed(4), 'sources:', sources);
          }
        }
      }
    });
    obs.observe({ type: 'layout-shift', buffered: true });
  } catch {
    // Ignore unsupported PerformanceObserver environments
  }
}

// Pre-warm the Render backend on app load (prevents 30s cold-start delay on first real request)
pingBackend();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
