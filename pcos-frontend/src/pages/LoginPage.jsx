import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, AlertCircle, Eye, EyeOff, Sparkles, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import Logo from '../components/Logo';

export default function LoginPage({ setCurrentRoute, onLoginSuccess, onDemoLogin, onShowToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const data = await api.login(email, password);
      onLoginSuccess(data.user, data.access_token);
      onShowToast(`Welcome back, ${data.user.full_name}.`);
    } catch (err) {
      console.error('Login error:', err);
      setErrorMsg(err.message || 'Invalid email or password. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemo = async () => {
    if (!onDemoLogin) return;
    setDemoLoading(true);
    setErrorMsg('');
    try {
      await onDemoLogin();
    } catch (err) {
      setErrorMsg(err.message || 'Demo login failed.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-var(--nav-h)-var(--safe-top))] [@media(max-height:560px)]:items-start bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6 lg:p-12">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
        {/* Left Informational Panel (compact header on <lg so form stays above the fold) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-teal-800 to-teal-900 text-white p-5 sm:p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10 space-y-3 lg:space-y-5">
            <div className="flex items-center gap-3">
              <Logo size="lg" className="shadow-sm border border-white/20" />
              <div>
                <span className="font-bold text-lg tracking-tight block">femora.</span>
                <span className="text-[11px] text-teal-200 lowercase tracking-wide block">your cycle, your rhythm</span>
              </div>
            </div>

            <div className="pt-1 lg:pt-2">
              <h2 className="text-xl sm:text-3xl font-extrabold leading-tight">
                Welcome Back
              </h2>
              <p className="hidden lg:block text-teal-100 text-sm mt-2 leading-relaxed">
                Sign in to access your cycle calendar, symptom history, lifestyle metrics, and doctor consultation summaries.
              </p>
            </div>
          </div>

          <div className="hidden lg:block relative z-10 pt-6 mt-6 border-t border-teal-700/60 text-xs text-teal-100 space-y-1">
            <div className="font-bold text-white">Demo Credentials</div>
            <div>Email: <code className="bg-white/10 px-1.5 py-0.5 rounded">krishna@example.com</code></div>
            <div>Password: <code className="bg-white/10 px-1.5 py-0.5 rounded">Password123!</code></div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-5 sm:p-10 lg:p-12 flex flex-col justify-center min-w-0">
          <div className="max-w-md w-full mx-auto space-y-5 sm:space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Log In to Your Account
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Enter your credentials to continue to your dashboard
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label htmlFor="login-email" className="femora-label">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    enterKeyHint="next"
                    aria-invalid={Boolean(errorMsg)}
                    aria-describedby={errorMsg ? 'login-error' : undefined}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="femora-input pl-10"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="login-password" className="femora-label">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    enterKeyHint="done"
                    aria-invalid={Boolean(errorMsg)}
                    aria-describedby={errorMsg ? 'login-error' : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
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

              {/* Keep signed in */}
              <label htmlFor="remember-me" className="flex items-center min-h-[44px] cursor-pointer">
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-teal-700 text-teal-700 border-slate-300 rounded focus:ring-teal-700"
                />
                <span className="ml-2.5 text-xs text-slate-600 font-medium">
                  Keep my session active on this browser
                </span>
              </label>

              {errorMsg && (
                <div id="login-error" role="alert" aria-live="assertive" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || demoLoading}
                aria-busy={isLoading}
                className="femora-btn-primary femora-btn-block min-h-[48px] rounded-xl hover:shadow-teal-700/20"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-4 h-4 shrink-0 order-last" aria-hidden="true" />
                )}
                <span>Log In</span>
              </button>
            </form>

            {onDemoLogin && (
              <div className="pt-1 space-y-2.5">
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={isLoading || demoLoading}
                  aria-busy={demoLoading}
                  className="femora-btn femora-btn-block rounded-xl bg-roseTint-50 border border-rose-200 text-rose-800 text-xs hover:bg-rose-100/70"
                >
                  {demoLoading ? (
                    <Loader2 className="w-4 h-4 text-rose-600 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                  )}
                  <span>One-Click Demo Login (Krishna Shah)</span>
                </button>

                <div className="lg:hidden p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">Demo Credentials:</span>
                  <span>
                    <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200">krishna@example.com</code>{' '}
                    / <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200">Password123!</code>
                  </span>
                </div>
              </div>
            )}

            <p className="text-center text-xs text-slate-500 pt-2">
              Need an account?{' '}
              <button
                type="button"
                onClick={() => setCurrentRoute('signup')}
                className="font-bold text-teal-700 hover:underline min-h-[44px] inline-flex items-center"
              >
                Sign Up
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
