import React, { useState, useEffect, useCallback } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import {
  TrendingUp,
  Brain,
  PlusCircle,
  Moon,
  Zap,
  Wind,
  Heart,
  AlertCircle,
  RefreshCw,
  CalendarDays,
  Info
} from 'lucide-react';
import { api } from '../services/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function AnalyticsPage({ setCurrentRoute }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const data = await api.getAnalyticsOverview();
      setAnalytics(data);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading && !analytics) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-pulse" aria-busy="true">
        <div className="h-32 bg-white rounded-3xl border border-slate-200/80" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-44 bg-white rounded-3xl border border-slate-200/80" />)}
        </div>
        <div className="h-80 bg-white rounded-3xl border border-slate-200/80" />
      </div>
    );
  }

  if (errorMsg && !analytics) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="bg-white p-8 rounded-3xl border border-rose-200 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">Could not load analytics</h2>
          <p className="text-sm text-slate-600">{errorMsg}</p>
          <button type="button" onClick={loadAnalytics} className="femora-btn-primary">
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const hasData = Boolean(analytics?.has_data);
  const symptomTrends = analytics?.symptom_trends || [];
  const lifestyleTrends = analytics?.lifestyle_trends || [];
  const cycleHistory = [...(analytics?.cycle?.history || [])].reverse();
  const corrs = analytics?.correlations || {};
  const examAnalysis = analytics?.exam_stress_analysis || null;

  const correlationCards = [
    {
      key: 'sleep_vs_fatigue',
      icon: Moon,
      color: 'text-emerald-700 bg-emerald-50',
      badge: 'Sleep & Fatigue',
      title: 'Sleep Duration vs. Daytime Fatigue',
      data: corrs.sleep_vs_fatigue,
    },
    {
      key: 'stress_vs_symptom_severity',
      icon: Zap,
      color: 'text-rose-700 bg-rose-50',
      badge: 'Stress & Symptoms',
      title: 'Stress Level vs. Symptom Severity',
      data: corrs.stress_vs_symptom_severity,
    },
    {
      key: 'water_vs_bloating',
      icon: Wind,
      color: 'text-cyan-700 bg-cyan-50',
      badge: 'Hydration & Bloating',
      title: 'Water Intake vs. Abdominal Bloating',
      data: corrs.water_vs_bloating,
    },
    {
      key: 'exercise_vs_mood',
      icon: Heart,
      color: 'text-teal-700 bg-teal-50',
      badge: 'Activity & Mood',
      title: 'Movement Duration vs. Mood Swings',
      data: corrs.exercise_vs_mood,
    },
  ];

  const symptomChartData = {
    labels: symptomTrends.map((t) => t.date),
    datasets: [
      {
        label: 'Bloating',
        data: symptomTrends.map((t) => t.bloating),
        borderColor: '#f43f5e',
        backgroundColor: 'rgba(244, 63, 94, 0.15)',
        tension: 0.3,
      },
      {
        label: 'Fatigue',
        data: symptomTrends.map((t) => t.fatigue),
        borderColor: '#00786f',
        backgroundColor: 'rgba(0, 120, 111, 0.15)',
        tension: 0.3,
      },
      {
        label: 'Acne',
        data: symptomTrends.map((t) => t.acne),
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.15)',
        tension: 0.3,
      },
    ],
  };

  const lifestyleChartData = {
    labels: lifestyleTrends.map((l) => l.day || l.date),
    datasets: [
      {
        label: 'Sleep (hrs)',
        data: lifestyleTrends.map((l) => l.sleep),
        backgroundColor: 'rgba(0, 120, 111, 0.8)',
        borderRadius: 6,
      },
      {
        label: 'Water (L)',
        data: lifestyleTrends.map((l) => l.water),
        backgroundColor: 'rgba(6, 182, 212, 0.75)',
        borderRadius: 6,
      },
      {
        label: 'Stress (1-10)',
        data: lifestyleTrends.map((l) => l.stress),
        backgroundColor: 'rgba(244, 63, 94, 0.75)',
        borderRadius: 6,
      },
    ],
  };

  const cycleChartData = {
    labels: cycleHistory.map((c) => c.start_date),
    datasets: [
      {
        label: 'Cycle Length (days)',
        data: cycleHistory.map((c) => c.cycle_length || 28),
        backgroundColor: 'rgba(244, 63, 94, 0.7)',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { boxWidth: 12, font: { size: 11 } }
      }
    },
    scales: {
      y: { beginAtZero: true }
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-1">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700 px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
          Health Pattern Analytics
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
          Cycle, Symptom &amp; Lifestyle Analytics
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          All charts and statistical Pearson correlations below are calculated directly from your persisted tracking logs.
        </p>
      </div>

      {!hasData ? (
        <div className="bg-white p-6 sm:p-12 rounded-3xl border border-slate-200/80 shadow-xs text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto border border-teal-100 shadow-xs">
            <Brain className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-xl font-bold text-slate-900">No logged analytics yet</h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Record cycle dates, symptoms, or daily lifestyle entries across multiple days to generate trend charts and correlations.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentRoute && setCurrentRoute('symptoms')}
              className="min-h-[44px] px-6 py-3 rounded-full bg-teal-700 text-white font-bold text-xs hover:bg-teal-800 transition-all shadow-md cursor-pointer flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Log Symptoms</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentRoute && setCurrentRoute('lifestyle')}
              className="min-h-[44px] px-6 py-3 rounded-full bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-all cursor-pointer"
            >
              Log Lifestyle Habits
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Summary Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500 uppercase">Wellness Score</div>
              <div className="text-2xl font-extrabold text-teal-800 mt-1">
                {analytics.lifestyle?.has_data ? `${analytics.lifestyle.wellness_score} / 100` : 'No Logs'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Composite of sleep, water, stress &amp; activity</p>
            </div>
            <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500 uppercase">Avg Symptom Severity</div>
              <div className="text-2xl font-extrabold text-rose-700 mt-1">
                {analytics.has_symptoms ? `${analytics.symptoms.average_severity} / 10` : 'No Logs'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {analytics.has_symptoms ? `Overall level: ${analytics.symptoms.severity_level}` : 'Log symptoms to compute'}
              </p>
            </div>
            <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500 uppercase">Cycle Regularity Score</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {analytics.has_cycles ? `${analytics.cycle.regularity_score} / 100` : 'No Logs'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {analytics.has_cycles ? `Std variance: ${analytics.cycle.cycle_variance} days` : 'Log cycle history'}
              </p>
            </div>
            <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500 uppercase">Paired Days Analyzed</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {analytics.lifestyle?.paired_days ?? 0} days
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Overlapping lifestyle + symptom log dates</p>
            </div>
          </div>

          {/* Interactive Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            <div className="lg:col-span-7 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Symptom Severity Trends</h2>
                <p className="text-xs text-slate-500">Bloating, fatigue, and acne scores over recent logged dates (0-10)</p>
              </div>
              {symptomTrends.length > 0 ? (
                <div className="h-64 sm:h-72 w-full">
                  <Line data={symptomChartData} options={{ ...chartOptions, scales: { y: { min: 0, max: 10 } } }} />
                </div>
              ) : (
                <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  No symptom entries logged yet.
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Recent Daily Habits</h2>
                <p className="text-xs text-slate-500">Sleep (hrs), hydration (L), and stress (1-10)</p>
              </div>
              {lifestyleTrends.length > 0 ? (
                <div className="h-64 sm:h-72 w-full">
                  <Bar data={lifestyleChartData} options={chartOptions} />
                </div>
              ) : (
                <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  No lifestyle logs recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Cycle Length Comparison + Exam Stress Analysis */}
          {cycleHistory.length > 0 && (
            <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-rose-600" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Historical Cycle Length Comparison</h2>
                  <p className="text-xs text-slate-500">Recorded cycle durations in days across logged periods</p>
                </div>
              </div>
              <div className="h-56 w-full">
                <Bar data={cycleChartData} options={chartOptions} />
              </div>
            </div>
          )}

          {/* Pearson Correlation Cards */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-800">Statistical Habit-Symptom Correlations</h2>
              <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                Pearson r requires at least 3 paired days with variation
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {correlationCards.map((card) => {
                const Icon = card.icon;
                const d = card.data || {};
                const coef = d.coefficient;
                const insufficient = d.insufficient_data !== false || coef === null || coef === undefined;
                const barPct = insufficient ? 0 : Math.min(100, Math.round(Math.abs(coef) * 100));

                return (
                  <div key={card.key} className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-3 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center gap-2">
                        <div className={`w-9 h-9 rounded-xl ${card.color} flex items-center justify-center shrink-0`}>
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {card.badge}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-slate-800">{card.title}</h3>
                        <div className="text-xs font-extrabold text-teal-800 mt-1">
                          {insufficient ? 'Need 3+ paired days' : `Pearson r = ${coef} (n = ${d.sample_size})`}
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          {d.insight || 'Log paired lifestyle and symptom entries to calculate correlation.'}
                        </p>
                      </div>
                    </div>

                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden pt-0">
                      <div className="bg-teal-700 h-full rounded-full transition-all duration-500" style={{ width: `${barPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {examAnalysis && (
            <div className="p-5 sm:p-6 rounded-3xl bg-amber-50/70 border border-amber-200 space-y-2 text-xs text-amber-900">
              <div className="font-bold uppercase tracking-wider text-amber-800">High-Stress Period Comparison</div>
              <p>
                Average stress during marked high-stress weeks: <strong>{examAnalysis.avg_stress_during_exams}/10</strong> vs. normal weeks: <strong>{examAnalysis.avg_stress_normal}/10</strong>. {examAnalysis.recommendation}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
