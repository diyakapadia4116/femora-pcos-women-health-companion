import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarDays,
  Sparkles,
  Activity,
  Heart,
  TrendingUp,
  ShieldAlert,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  AlertCircle,
  RefreshCw,
  Plus
} from 'lucide-react';
import { api } from '../services/api';
import PageContainer from '../components/PageContainer';

export default function DashboardPage({ user, onOpenQuickLog, setCurrentRoute, onShowToast }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const data = await api.getDashboardSummary();
      setDashboardData(data);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setErrorMsg(err.message || 'Unable to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <PageContainer className="animate-pulse">
        <div aria-busy="true" aria-label="Loading dashboard" className="space-y-6">
          <div className="h-28 bg-white rounded-3xl border border-slate-200/80" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-44 bg-white rounded-3xl border border-slate-200/80" />
            ))}
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-8 h-64 bg-white rounded-3xl border border-slate-200/80" />
            <div className="xl:col-span-4 h-64 bg-white rounded-3xl border border-slate-200/80" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (errorMsg && !dashboardData) {
    return (
      <PageContainer width="4xl">
        <div className="bg-white p-8 rounded-3xl border border-rose-200 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-700 mx-auto flex items-center justify-center">
            <AlertCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Could not load dashboard</h2>
          <p className="text-sm text-slate-600">{errorMsg}</p>
          <button
            type="button"
            onClick={fetchDashboard}
            className="femora-btn-primary"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </PageContainer>
    );
  }

  const d = dashboardData || {};
  const displayName = user?.full_name || d.user_name || 'User';
  const hasData = Boolean(
    d.has_data && (d.total_logs > 0 || d.cycle || (d.active_symptoms && d.active_symptoms.length > 0) || d.today_lifestyle)
  );

  const cycleDay = d?.cycle?.current_day || null;
  const cyclePhase = d?.cycle?.current_phase || 'Awaiting Cycle Log';
  const nextDays = d?.cycle?.next_period_days ?? null;
  const sleepHours = d?.today_lifestyle?.sleep_hours ?? null;
  const stepsCount = d?.today_lifestyle?.steps ? Number(d.today_lifestyle.steps).toLocaleString() : null;
  const waterLiters = d?.today_lifestyle?.water_liters ?? null;
  const symptomsList = Array.isArray(d?.active_symptoms) ? d.active_symptoms : [];
  const riskScore = d?.risk?.score ?? null;
  const riskLevel = d?.risk?.level || d?.risk?.category || 'Not Assessed';
  const phenotypeText = d?.risk?.phenotype ? d.risk.phenotype.split('(')[0] : (d?.risk?.guideline || 'Pending Assessment');
  const insightsList = Array.isArray(d?.latest_insights) ? d.latest_insights : [];

  return (
    <PageContainer>
      {/* Top Greeting Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-7 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight line-clamp-2 sm:truncate min-w-0">
              Welcome back, {displayName}
            </h1>
            {hasData && cyclePhase && (
              <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold border border-teal-100 shrink-0">
                {cyclePhase}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            {hasData
              ? 'Overview of your recorded cycles, symptoms, daily habits, and screening profile.'
              : 'Log your cycle, daily symptoms, or habits below to build your personal health overview.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenQuickLog}
          className="femora-btn-primary femora-btn-block sm:w-auto hover:shadow-teal-700/20 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Log Daily Stats</span>
        </button>
      </div>

      {/* Onboarding Banner when NO data entered yet */}
      {!hasData && (
        <div className="p-5 sm:p-8 rounded-3xl bg-gradient-to-br from-teal-50 via-rose-50/40 to-slate-50 border border-teal-100/80 shadow-xs space-y-6">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-teal-700 text-white text-xs font-extrabold uppercase tracking-wider rounded-full">
                Getting Started
              </span>
              <span className="text-xs font-semibold text-teal-800">
                0 logs recorded yet
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900">
              Start by Recording Your Own Baseline Data
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              No synthetic or placeholder patient entries are pre-filled on new accounts. Once you record period dates, symptoms, sleep, or screening answers, summaries and charts generate from your entries.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={onOpenQuickLog}
              className="p-5 bg-white rounded-2xl border border-teal-200/80 shadow-xs hover:shadow-md hover:border-teal-400 active:scale-98 transition-all text-left group cursor-pointer flex flex-col justify-between space-y-3 min-w-0"
            >
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700">1. Quick Daily Check-in</h3>
                <p className="text-xs text-slate-500 mt-1">Record symptoms, sleep, and water intake in one step.</p>
              </div>
              <span className="text-xs font-bold text-teal-700 inline-flex items-center gap-1">
                <span>Quick Log</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentRoute('cycle')}
              className="p-5 bg-white rounded-2xl border border-rose-200/80 shadow-xs hover:shadow-md hover:border-rose-400 active:scale-98 transition-all text-left group cursor-pointer flex flex-col justify-between space-y-3 min-w-0"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <CalendarDays className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-rose-700">2. Log Period Dates</h3>
                <p className="text-xs text-slate-500 mt-1">Enter your last period start date to estimate your cycle window.</p>
              </div>
              <span className="text-xs font-bold text-rose-700 inline-flex items-center gap-1">
                <span>Open Cycle Tracker</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentRoute('lifestyle')}
              className="p-5 bg-white rounded-2xl border border-emerald-200/80 shadow-xs hover:shadow-md hover:border-emerald-400 active:scale-98 transition-all text-left group cursor-pointer flex flex-col justify-between space-y-3 min-w-0"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Heart className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700">3. Track Habits</h3>
                <p className="text-xs text-slate-500 mt-1">Log sleep duration, water intake, stress, and activity.</p>
              </div>
              <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                <span>Open Lifestyle</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentRoute('risk')}
              className="p-5 bg-white rounded-2xl border border-amber-200/80 shadow-xs hover:shadow-md hover:border-amber-400 active:scale-98 transition-all text-left group cursor-pointer flex flex-col justify-between space-y-3 min-w-0"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-700">4. Risk Self-Check</h3>
                <p className="text-xs text-slate-500 mt-1">Review Rotterdam criteria items for physician discussion.</p>
              </div>
              <span className="text-xs font-bold text-amber-700 inline-flex items-center gap-1">
                <span>Start Self-Check</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Primary 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        {/* Card 1: Cycle Status */}
        <button
          type="button"
          onClick={() => setCurrentRoute('cycle')}
          className="text-left p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs card-hover active:scale-98 cursor-pointer space-y-4 w-full min-w-0"
        >
          <div className="flex justify-between items-start gap-2">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <CalendarDays className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 px-2.5 py-0.5 rounded-full bg-teal-50 shrink-0">
              Cycle Status
            </span>
          </div>

          <div className="min-w-0">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {cycleDay ? `Day ${cycleDay}` : 'Not Logged'}
            </div>
            <div className="text-xs font-semibold text-teal-700 mt-0.5 truncate">
              {cyclePhase}
            </div>
          </div>

          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-teal-700 h-full rounded-full transition-all duration-700"
              style={{ width: cycleDay ? `${Math.min(100, (cycleDay / 38) * 100)}%` : '0%' }}
            />
          </div>

          <p className="text-xs text-slate-500">
            {nextDays !== null
              ? <>Estimated next period in <strong className="text-slate-700 tabular-nums">~{nextDays} days</strong></>
              : 'Tap to log your period start date'}
          </p>
        </button>

        {/* Card 2: Latest Lifestyle */}
        <button
          type="button"
          onClick={() => setCurrentRoute('lifestyle')}
          className="text-left p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs card-hover active:scale-98 cursor-pointer space-y-4 w-full min-w-0"
        >
          <div className="flex justify-between items-start gap-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 px-2.5 py-0.5 rounded-full bg-emerald-50 shrink-0">
              Lifestyle
            </span>
          </div>

          <div className="min-w-0">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {sleepHours !== null ? `${sleepHours} hrs` : 'No Log Yet'}
            </div>
            <div className="text-xs font-semibold text-emerald-700 mt-0.5 truncate">
              {sleepHours !== null ? 'Latest Sleep Duration' : 'Awaiting Sleep Log'}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1 text-slate-600">
            <div className="bg-slate-50 p-2 rounded-xl min-w-0">
              <span className="text-slate-400 block text-[11px]">Steps</span>
              <strong className="tabular-nums truncate block">{stepsCount ?? '—'}</strong>
            </div>
            <div className="bg-slate-50 p-2 rounded-xl min-w-0">
              <span className="text-slate-400 block text-[11px]">Water</span>
              <strong className="tabular-nums truncate block">{waterLiters !== null ? `${waterLiters}L` : '—'}</strong>
            </div>
          </div>
        </button>

        {/* Card 3: Active Symptoms */}
        <button
          type="button"
          onClick={() => setCurrentRoute('symptoms')}
          className="text-left p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs card-hover active:scale-98 cursor-pointer space-y-4 w-full min-w-0"
        >
          <div className="flex justify-between items-start gap-2">
            <div className="w-10 h-10 rounded-2xl bg-roseTint-100 text-rose-700 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 px-2.5 py-0.5 rounded-full bg-roseTint-100 shrink-0">
              Symptoms
            </span>
          </div>

          <div className="min-w-0">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {symptomsList.length > 0 ? `${symptomsList.length} Logged` : '0 Logged'}
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5 truncate">
              {symptomsList.length > 0 ? 'Latest active signals' : 'No active symptoms logged'}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {symptomsList.length > 0 ? (
              symptomsList.slice(0, 3).map((s, idx) => (
                <span key={idx} className={`text-xs px-2.5 py-1 rounded-lg font-medium ${s.color || 'text-teal-700 bg-teal-50'}`}>
                  {s.name} ({s.severity}/10)
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-400">
                Tap to record daily symptom ratings
              </span>
            )}
          </div>
        </button>

        {/* Card 4: Informational Screening Score */}
        <button
          type="button"
          onClick={() => setCurrentRoute('risk')}
          className="text-left p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs card-hover active:scale-98 cursor-pointer space-y-4 w-full min-w-0"
        >
          <div className="flex justify-between items-start gap-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 px-2.5 py-0.5 rounded-full bg-amber-50 shrink-0">
              Risk Check
            </span>
          </div>

          <div className="min-w-0">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {riskScore !== null ? `${riskScore}%` : 'Pending'}
            </div>
            <div className="text-xs font-semibold text-amber-700 mt-0.5 truncate">
              {riskLevel}
            </div>
          </div>

          <div className="p-2 bg-amber-50/70 rounded-xl text-[11px] text-amber-900 leading-tight break-words">
            <strong>Screening:</strong> {phenotypeText}
          </div>
        </button>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
        {/* Left 8 Cols: Summary Insights & Phase Guidance */}
        <div className="xl:col-span-8 space-y-6 min-w-0">
          <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Recent Tracking Highlights</h2>
                  <p className="text-xs text-slate-500">
                    {hasData
                      ? 'Computed from your saved cycle, symptom, and lifestyle records'
                      : 'Record daily stats to populate your personal summary'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCurrentRoute('analytics')}
                className="femora-btn-ghost femora-btn-sm px-3 hover:underline"
              >
                <span>View Full Analytics</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              {insightsList.length > 0 ? (
                insightsList.map((insight, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-4 hover:bg-teal-50/40 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 px-2 py-0.5 rounded-full bg-teal-100/60">
                        {insight.tag}
                      </span>
                      <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed pt-1">
                        {insight.text}
                      </p>
                    </div>
                    <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-teal-700 shadow-xs shrink-0 mt-1">
                      <CheckCircle2 className="w-4 h-4 text-teal-600" aria-hidden="true" />
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 sm:p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-700 mx-auto flex items-center justify-center">
                    <TrendingUp className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">No trend summary yet</h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                      Log sleep, hydration, and symptom severity across multiple days so correlations can be calculated from your data.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenQuickLog}
                    className="femora-btn-primary femora-btn-sm px-5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Log First Entry</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Phase Guidance Card */}
          <div className="bg-gradient-to-r from-teal-800 to-teal-900 text-white p-6 sm:p-8 rounded-3xl shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5 relative overflow-hidden">
            <div className="relative z-10 space-y-2 max-w-lg">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                Wellness Guidance
              </span>
              <h2 className="text-lg sm:text-xl font-bold">
                {hasData ? `Focus Areas (${cyclePhase})` : 'Personalized Nutrition & Activity Guide'}
              </h2>
              <p className="text-xs text-teal-100 leading-relaxed">
                {hasData
                  ? 'Explore meal ideas, gentle movement routines, rest habits, and doctor discussion points aligned with your latest entries.'
                  : 'Once you log your period dates and daily habits, explore nutrition, movement, and rest guidance tailored to your cycle phase.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentRoute(hasData ? 'personalized' : 'cycle')}
              className="relative z-10 femora-btn femora-btn-block sm:w-auto femora-btn-sm px-6 py-3 bg-white text-teal-900 hover:bg-teal-50 shrink-0 shadow-md"
            >
              <span>{hasData ? 'Open Wellness Plan' : 'Set Cycle Date'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right 4 Cols: Module Navigation */}
        <div className="xl:col-span-4 space-y-6 min-w-0">
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Module Directory
            </h2>

            <div className="space-y-2">
              {[
                { id: 'cycle', title: 'Cycle Calendar', sub: 'Period log & cycle estimates', icon: CalendarDays, color: 'text-teal-700 bg-teal-50' },
                { id: 'symptoms', title: 'Symptom Logger', sub: 'Bloating, acne, fatigue & hair logs', icon: Activity, color: 'text-rose-600 bg-rose-50' },
                { id: 'lifestyle', title: 'Lifestyle Tracker', sub: 'Sleep, water, stress & activity', icon: Heart, color: 'text-emerald-700 bg-emerald-50' },
                { id: 'risk', title: 'Risk Self-Check', sub: 'Rotterdam criteria screening checklist', icon: ShieldAlert, color: 'text-amber-700 bg-amber-50' },
                { id: 'reports', title: 'Doctor Summary', sub: 'Printable consultation overview', icon: ArrowUpRight, color: 'text-indigo-700 bg-indigo-50' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentRoute(item.id)}
                    className="w-full min-h-[52px] p-3 rounded-2xl border border-slate-100 hover:border-teal-200 bg-slate-50/50 hover:bg-teal-50/30 active:scale-98 flex items-center justify-between transition-all text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl ${item.color} flex items-center justify-center shrink-0`}>
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 group-hover:text-teal-800 transition-colors">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {item.sub}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition-colors shrink-0" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
