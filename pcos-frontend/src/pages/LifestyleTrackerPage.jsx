import React, { useState, useEffect, useCallback } from 'react';
import {
  Moon,
  Dumbbell,
  Droplet,
  Smile,
  Save,
  Plus,
  Minus,
  Utensils,
  AlertCircle,
  RefreshCw,
  Trash2,
  Loader2
} from 'lucide-react';
import { api, toLocalIso } from '../services/api';
import StickyActionBar from '../components/StickyActionBar';
import PageContainer from '../components/PageContainer';

const LIFESTYLE_DRAFT_KEY = 'pcos_lifestyle_draft';

const DEFAULT_LIFESTYLE = {
  log_date: toLocalIso(new Date()),
  sleep_hours: 7.5,
  sleep_quality: 'Good',
  exercise_type: 'Strength Training',
  exercise_minutes: 30,
  diet_type: 'Low-GI & Balanced',
  water_liters: 2.0,
  stress_level: 4,
  steps_count: 5000,
  sugar_g: 24,
  protein_g: 75,
  is_exam_period: false
};

export default function LifestyleTrackerPage({ onShowToast }) {
  const [lifestyle, setLifestyle] = useState(() => {
    try {
      const saved = localStorage.getItem(LIFESTYLE_DRAFT_KEY);
      if (saved) return { ...DEFAULT_LIFESTYLE, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_LIFESTYLE;
  });

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [pastLogs, setPastLogs] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const logs = await api.getLifestyleLogs();
      setPastLogs(logs || []);
      if (logs && logs.length > 0 && !localStorage.getItem(LIFESTYLE_DRAFT_KEY)) {
        const latest = logs[logs.length - 1];
        setLifestyle({
          log_date: toLocalIso(new Date()),
          sleep_hours: latest.sleep_hours ?? 7.5,
          sleep_quality: latest.sleep_quality || 'Good',
          exercise_type: latest.exercise_type || latest.activity_type || 'Strength Training',
          exercise_minutes: latest.exercise_minutes ?? latest.activity_minutes ?? 30,
          diet_type: latest.diet_type || 'Low-GI & Balanced',
          water_liters: latest.water_liters ?? 2.0,
          stress_level: latest.stress_level ?? 4,
          steps_count: latest.steps_count ?? 5000,
          sugar_g: latest.sugar_g ?? 24,
          protein_g: latest.protein_g ?? 75,
          is_exam_period: Boolean(latest.is_exam_period)
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Could not load lifestyle logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      await api.addLifestyleLog(lifestyle);
      try { localStorage.removeItem(LIFESTYLE_DRAFT_KEY); } catch {}
      onShowToast('Lifestyle log saved. Dashboard and analytics updated.');
      await loadLogs();
    } catch (err) {
      console.error(err);
      onShowToast(err.message || 'Could not save lifestyle entry. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const adjustWater = (amount) => {
    setLifestyle((prev) => {
      const updated = {
        ...prev,
        water_liters: Math.max(0, Math.min(10, Number((Number(prev.water_liters || 0) + amount).toFixed(2))))
      };
      try { localStorage.setItem(LIFESTYLE_DRAFT_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const handleChange = (field, value) => {
    setLifestyle((prev) => {
      const updated = { ...prev, [field]: value };
      try { localStorage.setItem(LIFESTYLE_DRAFT_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const handleDeleteLog = async (id) => {
    try {
      await api.deleteLifestyleLog(id);
      setConfirmDeleteId(null);
      onShowToast('Lifestyle log removed.');
      await loadLogs();
    } catch (err) {
      onShowToast(err.message || 'Could not delete lifestyle log.', 'error');
    }
  };

  const recent7 = pastLogs.slice(-7);

  if (loading && pastLogs.length === 0) {
    return (
      <PageContainer className="animate-pulse">
        <div aria-busy="true" className="space-y-6">
          <div className="h-32 bg-white rounded-3xl border border-slate-200/80" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-52 bg-white rounded-3xl border border-slate-200/80" />)}
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 px-3 py-1 bg-emerald-50 rounded-full border border-emerald-100">
            Daily Habits &amp; Nutrition
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Lifestyle &amp; Nutrition Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Record sleep, activity, hydration, stress, and dietary patterns for longitudinal trend tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-2">
            <label htmlFor="life-log-date" className="text-xs font-bold text-slate-600 shrink-0">Date:</label>
            <input
              id="life-log-date"
              type="date"
              max={toLocalIso(new Date())}
              value={lifestyle.log_date}
              onChange={(e) => handleChange('log_date', e.target.value)}
              className="femora-input sm:w-auto font-semibold"
            />
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            aria-busy={isSaving}
            className="hidden xl:inline-flex femora-btn-primary px-6"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>Save Daily Log</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-800">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadLogs}
            className="femora-btn-secondary femora-btn-sm rounded-lg border-rose-200 text-rose-800 px-3 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Primary 4 Habit Cards */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
          {/* Sleep */}
          <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4 min-w-0">
            <div className="flex justify-between items-center">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <Moon className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                Sleep
              </span>
            </div>

            <div>
              <label htmlFor="life-sleep-hours" className="text-xs font-bold text-slate-600 block mb-1">
                Duration (Hours)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="life-sleep-hours"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  max="24"
                  value={lifestyle.sleep_hours}
                  onChange={(e) => handleChange('sleep_hours', Number(e.target.value))}
                  className="femora-input w-24 font-bold tabular-nums"
                />
                <span className="text-xs font-semibold text-slate-500">hours</span>
              </div>
            </div>

            <div>
              <label htmlFor="life-sleep-quality" className="text-xs font-bold text-slate-600 block mb-1">
                Sleep Quality
              </label>
              <select
                id="life-sleep-quality"
                value={lifestyle.sleep_quality}
                onChange={(e) => handleChange('sleep_quality', e.target.value)}
                className="femora-select font-medium text-slate-700 cursor-pointer"
              >
                <option value="Restless">Restless</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Deep">Deep / Restful</option>
              </select>
            </div>
          </div>

          {/* Physical Activity */}
          <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Dumbbell className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                Activity
              </span>
            </div>

            <div>
              <label htmlFor="life-activity-type" className="text-xs font-bold text-slate-600 block mb-1">
                Workout / Movement
              </label>
              <select
                id="life-activity-type"
                value={lifestyle.exercise_type}
                onChange={(e) => handleChange('exercise_type', e.target.value)}
                className="femora-select font-medium text-slate-700 cursor-pointer"
              >
                <option value="Strength Training">Strength / Resistance</option>
                <option value="Zone 2 Walking">Zone 2 Walking</option>
                <option value="Morning Yoga">Morning Yoga / Pilates</option>
                <option value="HIIT Cardio">Cardio / Cycling</option>
                <option value="Rest Day">Rest &amp; Recovery</option>
              </select>
            </div>

            <div>
              <label htmlFor="life-activity-mins" className="text-xs font-bold text-slate-600 block mb-1">
                Duration (Minutes)
              </label>
              <input
                id="life-activity-mins"
                type="number"
                inputMode="numeric"
                min="0"
                max="300"
                value={lifestyle.exercise_minutes}
                onChange={(e) => handleChange('exercise_minutes', Number(e.target.value))}
                className="femora-input font-bold tabular-nums"
              />
            </div>
          </div>

          {/* Hydration */}
          <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
                <Droplet className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2.5 py-0.5 rounded-full">
                Hydration
              </span>
            </div>

            <div className="text-center py-1">
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums">{lifestyle.water_liters} L</div>
              <p className="text-xs text-slate-500 mt-0.5">Recommended target ~2.5 L/day</p>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => adjustWater(-0.25)}
                aria-label="Decrease water intake by 250 milliliters"
                className="femora-btn-icon bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-xs font-bold text-slate-600">250 ml</span>
              <button
                type="button"
                onClick={() => adjustWater(0.25)}
                aria-label="Increase water intake by 250 milliliters"
                className="femora-btn-icon bg-teal-700 hover:bg-teal-800 text-white hover:text-white"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Stress & Steps */}
          <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <Smile className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full">
                Stress &amp; Steps
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <label htmlFor="life-stress">Perceived Stress</label>
                <span className="text-teal-700 tabular-nums">{lifestyle.stress_level} / 10</span>
              </div>
              <div className="min-h-[44px] flex items-center">
                <input
                  id="life-stress"
                  type="range"
                  min="1"
                  max="10"
                  value={lifestyle.stress_level}
                  onChange={(e) => handleChange('stress_level', Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label htmlFor="life-steps" className="text-xs font-bold text-slate-600 block mb-1">
                Daily Steps
              </label>
              <input
                id="life-steps"
                type="number"
                inputMode="numeric"
                min="0"
                max="100000"
                value={lifestyle.steps_count}
                onChange={(e) => handleChange('steps_count', Number(e.target.value))}
                className="femora-input font-bold tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Nutrition & Context Card */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Utensils className="w-4 h-4 text-teal-700" aria-hidden="true" />
            <h2>Nutrition &amp; Daily Context</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-end">
            <div>
              <label htmlFor="life-diet-type" className="text-xs font-bold text-slate-600 block mb-1">
                Dietary Pattern
              </label>
              <select
                id="life-diet-type"
                value={lifestyle.diet_type}
                onChange={(e) => handleChange('diet_type', e.target.value)}
                className="femora-select font-medium text-slate-700 cursor-pointer"
              >
                <option value="Low-GI & Balanced">Low-GI &amp; Balanced</option>
                <option value="Anti-inflammatory">Anti-inflammatory</option>
                <option value="Vegetarian High-Protein">Vegetarian High-Protein</option>
                <option value="Balanced">Standard Balanced</option>
                <option value="High Sugar / Processed">Higher Sugar / Convenience</option>
              </select>
            </div>

            <div>
              <label htmlFor="life-protein" className="text-xs font-bold text-slate-600 block mb-1">
                Estimated Protein (g)
              </label>
              <input
                id="life-protein"
                type="number"
                inputMode="numeric"
                min="0"
                max="400"
                value={lifestyle.protein_g}
                onChange={(e) => handleChange('protein_g', Number(e.target.value))}
                className="femora-input font-bold tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="life-sugar" className="text-xs font-bold text-slate-600 block mb-1">
                Added Sugar (g)
              </label>
              <input
                id="life-sugar"
                type="number"
                inputMode="numeric"
                min="0"
                max="300"
                value={lifestyle.sugar_g}
                onChange={(e) => handleChange('sugar_g', Number(e.target.value))}
                className="femora-input font-bold tabular-nums"
              />
            </div>

            <label htmlFor="life-exam-period" className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 cursor-pointer">
              <input
                id="life-exam-period"
                type="checkbox"
                checked={Boolean(lifestyle.is_exam_period)}
                onChange={(e) => handleChange('is_exam_period', e.target.checked)}
                className="w-4 h-4 accent-teal-700 text-teal-700 rounded border-slate-300"
              />
              <span className="text-xs font-semibold text-slate-700">High-stress / exam period</span>
            </label>
          </div>
        </div>

        <StickyActionBar variant="page">
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="femora-btn-primary femora-btn-block sm:w-auto px-8"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Save Daily Log</span>
            </button>
          </div>
        </StickyActionBar>
      </form>

      {/* Progress Visualization + Historical Records */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
        <div className="xl:col-span-6 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 min-w-0">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Recent 7-Log Sleep &amp; Hydration Progress
          </h2>
          {recent7.length > 0 ? (
            <div className="space-y-3">
              {recent7.map((item) => (
                <div key={item.id || item.log_date} className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 font-semibold text-slate-700 min-w-0">
                    <span>{item.log_date}</span>
                    <span className="tabular-nums">{item.sleep_hours}h sleep | {item.water_liters}L water | Stress {item.stress_level}/10</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="min-w-0 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full"
                        style={{ width: `${Math.min(100, ((item.sleep_hours || 0) / 10) * 100)}%` }}
                      />
                    </div>
                    <div className="min-w-0 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan-500 rounded-full"
                        style={{ width: `${Math.min(100, ((item.water_liters || 0) / 3) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
              Save your first lifestyle log above to visualize sleep and hydration progress.
            </div>
          )}
        </div>

        <div className="xl:col-span-6 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 min-w-0">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Recorded Lifestyle History ({pastLogs.length})
          </h2>
          <div className="space-y-2 max-h-[min(18rem,60dvh)] overflow-y-auto pr-1 text-xs">
            {pastLogs.length > 0 ? (
              [...pastLogs].reverse().map((item) => (
                <div key={item.id || item.log_date} className="p-3 bg-slate-50 rounded-xl flex justify-between items-center gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800">{item.log_date}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {item.exercise_type || item.activity_type} ({item.exercise_minutes ?? item.activity_minutes}m) | {item.diet_type || 'Balanced'}
                    </div>
                  </div>

                  {confirmDeleteId === item.id ? (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(item.id)}
                        className="femora-btn-danger femora-btn-sm rounded-lg bg-rose-600 text-white hover:bg-rose-700 px-3"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="femora-btn-secondary femora-btn-sm rounded-lg px-3"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete lifestyle entry for ${item.log_date}`}
                      className="femora-btn-icon hover:text-rose-600 hover:bg-rose-50 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))
            ) : (
              <div className="p-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
                No lifestyle history saved yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Evidence-based Habit Tips */}
      <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
        <h2 className="text-lg font-bold text-slate-900">
          Practical Daily Routine Reference
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          <div className="p-5 rounded-2xl bg-teal-50/60 border border-teal-100 space-y-2 min-w-0">
            <h3 className="text-xs font-bold text-teal-800 uppercase tracking-wider">Morning Hydration &amp; Light</h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Starting the day with water and natural morning light supports circadian rhythm regularity alongside balanced meals.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-2 min-w-0">
            <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Fiber &amp; Protein First</h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Eating non-starchy vegetables and protein prior to refined carbohydrates can help reduce post-meal glucose spikes.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-2 min-w-0 md:col-span-2 xl:col-span-1">
            <h3 className="text-xs font-bold text-indigo-800 uppercase tracking-wider">Consistent Low-Impact Movement</h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Regular resistance training and post-meal walking support insulin sensitivity without excessive physical stress.
            </p>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
