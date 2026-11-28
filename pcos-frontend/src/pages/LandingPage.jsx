import React, { useState } from 'react';
import {
  CalendarDays,
  ShieldCheck,
  Sparkles,
  CheckCircle,
  ArrowRight,
  Heart,
  ChevronRight,
  Activity
} from 'lucide-react';

export default function LandingPage({ setCurrentRoute, onDemoLogin, user }) {
  const [demoLoading, setDemoLoading] = useState(false);

  const handleDemo = async () => {
    if (!onDemoLogin) return;
    setDemoLoading(true);
    try {
      await onDemoLogin();
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-12 sm:py-16 lg:py-24 hero-gradient border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Hero Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-100 text-teal-800 text-xs font-bold uppercase tracking-wider">
                <Activity className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                <span>PCOS Cycle &amp; Health Companion</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
                Structured Tracking for <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-700 via-teal-600 to-rose-400">
                  PCOS &amp; Cycle Health
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                Designed for irregular cycles and hormone-related symptoms. Record daily habits, examine habit-symptom correlations, and prepare clear consultation summaries for healthcare visits.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
                {user ? (
                  <button
                    type="button"
                    onClick={() => setCurrentRoute('dashboard')}
                    className="min-h-[48px] px-7 py-3.5 rounded-full bg-teal-700 text-white font-bold text-sm sm:text-base hover:bg-teal-800 transition-all shadow-lg hover:shadow-teal-700/25 flex items-center justify-center gap-2 group active:scale-98"
                  >
                    <span>Open Dashboard</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setCurrentRoute('signup')}
                      className="min-h-[48px] px-7 py-3.5 rounded-full bg-teal-700 text-white font-bold text-sm sm:text-base hover:bg-teal-800 transition-all shadow-lg hover:shadow-teal-700/25 flex items-center justify-center gap-2 group active:scale-98"
                    >
                      <span>Create Free Account</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentRoute('login')}
                      className="min-h-[48px] px-7 py-3.5 rounded-full bg-white text-teal-800 font-bold text-sm sm:text-base border border-teal-200 hover:bg-teal-50 transition-all shadow-sm flex items-center justify-center gap-2"
                    >
                      <span>Sign In</span>
                      <ChevronRight className="w-4 h-4 text-teal-600" aria-hidden="true" />
                    </button>
                    {onDemoLogin && (
                      <button
                        type="button"
                        onClick={handleDemo}
                        disabled={demoLoading}
                        className="min-h-[48px] px-6 py-3.5 rounded-full bg-roseTint-50 text-rose-800 font-bold text-sm border border-rose-200 hover:bg-rose-100/70 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                      >
                        <Sparkles className="w-4 h-4 text-rose-600" aria-hidden="true" />
                        <span>{demoLoading ? 'Opening Demo...' : 'Explore Demo Profile'}</span>
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Trust Highlights (non-fabricated product scope) */}
              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  Adapts to 21-60+ day cycles
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  Printable doctor consultation summary
                </span>
              </div>
            </div>

            {/* Right Hero Visual Card */}
            <div className="lg:col-span-5 relative flex justify-center">
              <div className="relative w-full max-w-md rounded-3xl bg-white p-5 sm:p-6 shadow-xl border border-slate-100">
                <div className="w-full h-56 sm:h-64 rounded-2xl bg-gradient-to-tr from-teal-50 via-roseTint-50 to-emerald-50 flex items-center justify-center p-6 text-center border border-teal-50 relative overflow-hidden">
                  <div className="relative z-10 space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-teal-700 text-white flex items-center justify-center mx-auto shadow-lg shadow-teal-700/25">
                      <Heart className="w-8 h-8 text-rose-200 fill-rose-200" aria-hidden="true" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800">Organized PCOS Care</h2>
                    <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                      Cycle logging, symptom tracking, lifestyle correlations, and clinician-ready summary reports in one workspace.
                    </p>
                  </div>
                </div>

                {/* Product capability cards */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="p-3 bg-teal-50/70 rounded-xl border border-teal-100">
                    <div className="text-xs text-teal-800 font-bold">Adaptive Estimates</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">Calculated from your logged cycle intervals</div>
                  </div>
                  <div className="p-3 bg-roseTint-50 rounded-xl border border-rose-100">
                    <div className="text-xs text-rose-800 font-bold">Rotterdam Context</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">Structured self-check for doctor discussions</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Section */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3">
            <p className="text-xs font-bold text-teal-700 uppercase tracking-wider">Why femora?</p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
              Built for irregular cycles and daily tracking.
            </h2>
            <p className="text-slate-600 text-sm sm:text-base">
              Standard period apps assume a fixed 28-day schedule. Femora helps you record variable patterns and examine how sleep, stress, and nutrition align with your symptoms.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200/80 card-hover space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center">
                <CalendarDays className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">Cycle &amp; Phase Tracking</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Log custom cycle lengths, period duration, flow intensity, and receive estimated next-period and ovulation windows.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200/80 card-hover space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">Informational Risk Check</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Review common Rotterdam criteria markers and metabolic risk factors so you know which questions and lab tests to ask a clinician about.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200/80 card-hover space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-roseTint-100 text-rose-700 flex items-center justify-center">
                <Sparkles className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">Lifestyle &amp; Habit Guidance</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Track sleep, water intake, movement, and stress alongside your symptoms to see practical nutrition and rest suggestions tailored to your logs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Deep Dive 1: Cycle Tracking */}
      <section className="py-16 sm:py-20 bg-[#F8FAFC] border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs font-bold text-teal-700 uppercase tracking-wider px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
                Core Module
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
                Cycle tracking built around real variability.
              </h2>
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                Track cycles whether they are 26 days or 45+ days. Estimated dates adapt automatically from your recorded cycle history.
              </p>
              <div className="space-y-3 pt-1">
                {[
                  'Custom cycle length and period duration logging',
                  'Estimated ovulation and future period windows',
                  'Flow intensity and cervical mucus notes',
                  'Active hormonal phase context across your month'
                ].map((text, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-semibold text-slate-700">{text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center">
              <div className="w-full max-w-md p-5 sm:p-6 bg-white rounded-3xl shadow-xl border border-slate-200 space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <div className="font-bold text-slate-800">Sample Cycle Calendar</div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700">Follicular Phase</span>
                </div>
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center text-xs font-medium text-slate-400">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i}>{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center text-xs">
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                    const isPeriod = day >= 1 && day <= 5;
                    const isFertile = day >= 12 && day <= 16;
                    const isToday = day === 9;
                    return (
                      <div
                        key={day}
                        className={`h-9 flex items-center justify-center rounded-xl font-medium ${
                          isToday
                            ? 'bg-teal-700 text-white font-bold ring-2 ring-teal-200'
                            : isPeriod
                            ? 'bg-rose-100 text-rose-800 font-semibold'
                            : isFertile
                            ? 'bg-teal-50 text-teal-700 font-semibold'
                            : 'text-slate-600'
                        }`}
                      >
                        {day}
                      </div>
                    );
                  })}
                </div>
                <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 flex flex-wrap justify-between gap-2">
                  <span>Estimated Ovulation Window: <strong>Days 12-16</strong></span>
                  <span className="text-teal-700 font-semibold">Estimate Preview</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Deep Dive 2: Symptom Tracking */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 flex justify-center">
              <div className="w-full max-w-md p-5 sm:p-6 bg-slate-50 rounded-3xl border border-slate-200 shadow-md space-y-4">
                <div className="text-sm font-bold text-slate-700 uppercase tracking-wide">Symptom Severity Preview</div>
                <div className="space-y-3">
                  {[
                    { label: 'Acne & Breakouts', val: '0 - 10 Scale', color: 'bg-amber-400', pct: '40%' },
                    { label: 'Bloating / Digestive', val: '0 - 10 Scale', color: 'bg-rose-500', pct: '60%' },
                    { label: 'Fatigue / Low Energy', val: '0 - 10 Scale', color: 'bg-teal-600', pct: '70%' },
                    { label: 'Hair Fall / Excess Hair', val: '0 - 10 Scale', color: 'bg-emerald-500', pct: '30%' },
                  ].map((s, idx) => (
                    <div key={idx} className="bg-white p-3.5 rounded-2xl border border-slate-200/60 shadow-xs space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{s.label}</span>
                        <span className="text-slate-500">{s.val}</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${s.color} rounded-full`} style={{ width: s.pct }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <span className="text-xs font-bold text-teal-700 uppercase tracking-wider px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
                Core Module
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
                Log daily symptoms and spot lifestyle connections.
              </h2>
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                Record severity scores from 0 to 10 across 8 symptom dimensions. Once multiple paired days are logged, Pearson correlation calculations help identify habits associated with flare-ups.
              </p>
              <div className="space-y-3 pt-1">
                {[
                  'Daily physical and mood severity ratings',
                  'Sleep, water, stress, activity, and diet tracking',
                  'Statistical Pearson correlations across paired days',
                  'Printable consultation summary for medical visits'
                ].map((text, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-semibold text-slate-700">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="py-16 sm:py-20 bg-teal-50/60 border-t border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
            Start tracking with structured clarity
          </h2>
          <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto">
            Keep your cycle history, symptom notes, lifestyle metrics, and clinician summaries organized in one place. For informational tracking and not a substitute for professional medical diagnosis.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCurrentRoute(user ? 'dashboard' : 'signup')}
              className="min-h-[48px] px-8 py-3.5 rounded-full bg-teal-700 text-white font-bold text-sm sm:text-base hover:bg-teal-800 transition-all shadow-md active:scale-98 inline-flex items-center justify-center gap-2"
            >
              <span>{user ? 'Go to Dashboard' : 'Create Free Account'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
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
            <p>Health tracking companion for educational and consultation preparation use.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
