import React from 'react';
import { ShieldCheck, Heart, TrendingUp } from 'lucide-react';
import Footer from '../components/Footer';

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
      <Footer
        setCurrentRoute={setCurrentRoute}
        tagline="Informational wellness tracking companion."
      />
    </div>
  );
}
