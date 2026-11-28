import React, { useState } from 'react';
import { Lock, Mail, User, CheckCircle2, AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import Logo from '../components/Logo';

export default function SignupPage({ setCurrentRoute, onLoginSuccess, onShowToast }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [age, setAge] = useState(25);
  const [heightCm, setHeightCm] = useState(165);
  const [weightKg, setWeightKg] = useState(64);
  const [cycleRegularity, setCycleRegularity] = useState('Irregular');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('Please confirm the informational terms before continuing.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const data = await api.signup({
        email,
        password,
        full_name: fullName,
        age: Number(age),
        height_cm: Number(heightCm),
        weight_kg: Number(weightKg),
        cycle_regularity: cycleRegularity
      });

      onLoginSuccess(data.user, data.access_token);
      onShowToast(`Account created successfully. Welcome to femora, ${data.user.full_name}.`);
    } catch (err) {
      console.error('Registration error:', err);
      setErrorMsg(err.message || 'Registration failed. Please check your entries and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-var(--nav-h)-var(--safe-top))] [@media(max-height:560px)]:items-start bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6 lg:p-12">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
        {/* Left Informational Panel (compact header on <lg so form stays visible) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-teal-800 to-teal-900 text-white p-5 sm:p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10 space-y-3 lg:space-y-6">
            <div className="flex items-center gap-3">
              <Logo size="lg" className="shadow-sm border border-white/20" />
              <div>
                <span className="font-bold text-lg tracking-tight block">femora.</span>
                <span className="text-[11px] text-teal-200 lowercase tracking-wide block">your cycle, your rhythm</span>
              </div>
            </div>

            <div className="pt-1 lg:pt-2">
              <h2 className="text-xl sm:text-3xl font-extrabold leading-tight">
                Create Your Health Profile
              </h2>
              <p className="hidden lg:block text-teal-100 text-sm mt-3 leading-relaxed">
                Set your baseline metrics to begin tracking cycles, daily symptoms, lifestyle habits, and doctor consultation summaries.
              </p>
            </div>

            {/* Capabilities */}
            <div className="hidden lg:block space-y-4 pt-2">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Adaptive Cycle &amp; Ovulation Estimates</h3>
                  <p className="text-[11px] text-teal-200/80">Calculated from your logged cycle length, even when irregular.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Habit &amp; Symptom Correlations</h3>
                  <p className="text-[11px] text-teal-200/80">Examine how sleep, stress, water, and activity align with your logs.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Doctor Consultation Summaries</h3>
                  <p className="text-[11px] text-teal-200/80">Printable reports summarizing your cycles, symptoms, and screening factors.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="hidden lg:block relative z-10 text-[11px] text-teal-200/90 mt-6 pt-4 border-t border-teal-700/60">
            Your records are scoped to your signed-in account and isolated from other users.
          </div>
        </div>

        {/* Right Registration Form */}
        <div className="lg:col-span-7 p-5 sm:p-10 lg:p-12 flex flex-col justify-center min-w-0">
          <div className="max-w-md w-full mx-auto space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Create Your Profile
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Enter your details to personalize your tracking baseline
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full Name */}
              <div>
                <label htmlFor="signup-name" className="femora-label mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    aria-invalid={Boolean(errorMsg && !fullName.trim())}
                    aria-describedby={errorMsg ? 'signup-error' : undefined}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jane Doe"
                    className="femora-input pl-10"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label htmlFor="signup-email" className="femora-label mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    autoComplete="email"
                    enterKeyHint="next"
                    aria-invalid={Boolean(errorMsg)}
                    aria-describedby={errorMsg ? 'signup-error' : undefined}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="femora-input pl-10"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="signup-password" className="femora-label mb-1">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    enterKeyHint="next"
                    aria-invalid={Boolean(errorMsg && password.length < 6)}
                    aria-describedby={errorMsg ? 'signup-error' : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="femora-input pl-10 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-slate-700 rounded-r-xl"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {/* Health Metrics Grid */}
              <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5 sm:gap-3">
                <div>
                  <label htmlFor="signup-age" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Age
                  </label>
                  <input
                    id="signup-age"
                    type="number"
                    inputMode="numeric"
                    enterKeyHint="next"
                    min="14"
                    max="90"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="femora-input px-2.5 sm:px-3"
                  />
                </div>
                <div>
                  <label htmlFor="signup-height" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Height (cm)
                  </label>
                  <input
                    id="signup-height"
                    type="number"
                    inputMode="decimal"
                    enterKeyHint="next"
                    min="100"
                    max="230"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="femora-input px-2.5 sm:px-3"
                  />
                </div>
                <div>
                  <label htmlFor="signup-weight" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Weight (kg)
                  </label>
                  <input
                    id="signup-weight"
                    type="number"
                    inputMode="decimal"
                    enterKeyHint="done"
                    min="25"
                    max="250"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="femora-input px-2.5 sm:px-3"
                  />
                </div>
              </div>

              {/* Cycle Regularity */}
              <div>
                <span className="femora-label">
                  Typical Cycle Pattern
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {['Regular (24-35d)', 'Irregular (>35d)', 'Absent / Rare'].map((type) => {
                    const key = type.split(' ')[0];
                    const isSelected = cycleRegularity === key;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setCycleRegularity(key)}
                        aria-pressed={isSelected}
                        className={`femora-chip rounded-xl px-2 py-2 ${
                          isSelected
                            ? 'bg-teal-50 border-teal-600 text-teal-800 font-bold shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 font-medium'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Terms Checkbox */}
              <label htmlFor="agree-terms" className="flex items-start min-h-[44px] pt-1 cursor-pointer">
                <input
                  id="agree-terms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="w-4 h-4 mt-1 accent-teal-700 text-teal-700 border-slate-300 rounded focus:ring-teal-700 shrink-0"
                />
                <span className="ml-2.5 block text-xs text-slate-600 leading-relaxed">
                  I understand Femora is a personal health tracking companion for informational use and does not provide medical diagnosis.
                </span>
              </label>

              {errorMsg && (
                <div id="signup-error" role="alert" aria-live="assertive" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isLoading}
                aria-busy={isLoading}
                className="femora-btn-primary femora-btn-block min-h-[48px] rounded-xl hover:shadow-teal-700/20"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-4 h-4 shrink-0 order-last" aria-hidden="true" />
                )}
                <span>Create Free Account</span>
              </button>
            </form>

            <p className="text-center text-xs text-slate-500 pt-1">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setCurrentRoute('login')}
                className="font-bold text-teal-700 hover:underline min-h-[44px] min-w-[44px] px-1.5 inline-flex items-center justify-center"
              >
                Log In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
