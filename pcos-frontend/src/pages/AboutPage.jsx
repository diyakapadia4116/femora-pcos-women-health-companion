import React from 'react';
import { ShieldCheck, Heart, TrendingUp } from 'lucide-react';

export default function AboutPage({ setCurrentRoute }) {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Hero */}
      <section className="py-12 sm:py-20 bg-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700 px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
            About Femora
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            PCOS Tracking Built Around <br className="hidden sm:inline" />
            <span className="text-teal-700">Data Clarity and Empathy</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Polycystic Ovary Syndrome (PCOS) commonly involves irregular cycles and overlapping symptoms, yet many cycle trackers assume a uniform 28-day schedule. Femora helps users record variable cycles, identify habit patterns, and organize factual health summaries for clinical appointments.
          </p>
        </div>
      </section>

      {/* 3 Core Pillars */}
      <section className="py-12 sm:py-16 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Statistical Pattern Analysis</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Combines interval averaging, cycle variability tracking, and Pearson correlation across paired lifestyle and symptom entries when sufficient multi-day data is recorded.
            </p>
          </div>

          <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Rotterdam Criteria Framework</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Helps organize commonly discussed markers (cycle irregularity, androgenic signs, and ultrasound findings) into structured informational summaries for healthcare consultations, without replacing clinical diagnosis.
            </p>
          </div>

          <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-roseTint-100 text-rose-700 flex items-center justify-center">
              <Heart className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Calm, Focused Interface</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Uses clear daily controls and quick logging workflows so keeping track of sleep, water, stress, symptoms, and period dates takes minimal effort across desktop and mobile devices.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full overflow-hidden shadow-xs border border-slate-200 shrink-0">
                <img src="/logo.jpg" alt="femora logo" className="w-full h-full object-cover" />
              </div>
              <span className="font-bold text-teal-800 text-lg">femora.</span>
            </div>
            <div className="flex flex-wrap justify-center gap-6 text-xs text-slate-500 font-medium">
              <button type="button" onClick={() => setCurrentRoute('landing')} className="min-h-[44px] px-2 hover:text-teal-700">Features</button>
              <button type="button" onClick={() => setCurrentRoute('about')} className="min-h-[44px] px-2 hover:text-teal-700">About Platform</button>
              <button type="button" onClick={() => setCurrentRoute('contact')} className="min-h-[44px] px-2 hover:text-teal-700">Contact Team</button>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-400">
            <p>© 2026 femora.</p>
            <p>Informational wellness tracking companion.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
