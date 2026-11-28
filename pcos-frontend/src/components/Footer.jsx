import React from 'react';
import Logo from './Logo';

export default function Footer({
  setCurrentRoute,
  tagline = 'Health tracking companion for educational and consultation preparation use.',
}) {
  return (
    <footer className="bg-white border-t border-slate-200 pt-10 sm:pt-12 pb-[max(2.5rem,var(--safe-bottom))]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3">
            <Logo size="sm" className="shadow-xs border border-slate-200" />
            <span className="font-bold text-teal-800 text-lg">femora.</span>
          </div>
          {setCurrentRoute && (
            <div className="flex flex-wrap justify-center gap-4 sm:gap-6 text-xs text-slate-500 font-medium">
              <button
                type="button"
                onClick={() => setCurrentRoute('landing')}
                className="min-h-[44px] px-3 hover:text-teal-700 inline-flex items-center"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => setCurrentRoute('about')}
                className="min-h-[44px] px-3 hover:text-teal-700 inline-flex items-center"
              >
                About Platform
              </button>
              <button
                type="button"
                onClick={() => setCurrentRoute('contact')}
                className="min-h-[44px] px-3 hover:text-teal-700 inline-flex items-center"
              >
                Contact Team
              </button>
            </div>
          )}
        </div>
        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-500">
          <p>© 2026 femora.</p>
          <p>{tagline}</p>
        </div>
      </div>
    </footer>
  );
}
