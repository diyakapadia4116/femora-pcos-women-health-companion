import React, { useState, useEffect, useCallback } from 'react';
import {
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Trash2,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { api, toLocalIso } from '../services/api';

const DRAFT_KEY = 'pcos_symptom_draft';

const SYMPTOM_META = [
  { key: 'bloating_severity', label: 'Bloating & Digestive Discomfort', desc: 'Abdominal swelling or pressure after meals', category: 'Digestive & Energy', color: 'accent-rose-500' },
  { key: 'fatigue_severity', label: 'Fatigue & Low Energy', desc: 'Daytime sluggishness or afternoon energy dip', category: 'Digestive & Energy', color: 'accent-teal-700' },
  { key: 'acne_severity', label: 'Acne & Skin Breakouts', desc: 'Jawline or recurring inflammatory breakouts', category: 'Hormonal / Skin', color: 'accent-amber-500' },
  { key: 'hair_fall_severity', label: 'Scalp Hair Shedding', desc: 'Noticeable hair thinning or shedding', category: 'Hormonal / Skin', color: 'accent-emerald-600' },
  { key: 'hirsutism_severity', label: 'Excess Facial or Body Hair', desc: 'Coarse hair growth on chin, upper lip, or torso', category: 'Hormonal / Skin', color: 'accent-teal-600' },
  { key: 'cramps_severity', label: 'Pelvic Cramps & Pain', desc: 'Lower abdominal or lower back discomfort', category: 'Pain & Mood', color: 'accent-red-600' },
  { key: 'mood_swings_severity', label: 'Mood Swings & Irritability', desc: 'Emotional sensitivity, tension, or anxious shifts', category: 'Pain & Mood', color: 'accent-purple-600' },
  { key: 'headaches_severity', label: 'Headaches / Migraines', desc: 'Tension headaches or pressure behind eyes', category: 'Pain & Mood', color: 'accent-indigo-600' },
];

const CATEGORIES = ['All', 'Digestive & Energy', 'Hormonal / Skin', 'Pain & Mood'];

const BLANK_SYMPTOMS = {
  log_date: toLocalIso(new Date()),
  acne_severity: 0,
  hair_fall_severity: 0,
  hirsutism_severity: 0,
  bloating_severity: 0,
  fatigue_severity: 0,
  mood_swings_severity: 0,
  cramps_severity: 0,
  headaches_severity: 0,
  daily_notes: ''
};

export default function SymptomTrackerPage({ onShowToast, setCurrentRoute }) {
  const [symptoms, setSymptoms] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return { ...BLANK_SYMPTOMS, ...JSON.parse(saved) };
    } catch {}
    return BLANK_SYMPTOMS;
  });

  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [recentLogs, setRecentLogs] = useState([]);
  const [justSaved, setJustSaved] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const logs = await api.getSymptomLogs();
      setRecentLogs(logs || []);
      if (logs && logs.length > 0 && !localStorage.getItem(DRAFT_KEY)) {
        const latest = logs[logs.length - 1];
        setSymptoms({
          log_date: toLocalIso(new Date()),
          acne_severity: latest.acne_severity || 0,
          hair_fall_severity: latest.hair_fall_severity || 0,
          hirsutism_severity: latest.hirsutism_severity || 0,
          bloating_severity: latest.bloating_severity || 0,
          fatigue_severity: latest.fatigue_severity || 0,
          mood_swings_severity: latest.mood_swings_severity || 0,
          cramps_severity: latest.cramps_severity || 0,
          headaches_severity: latest.headaches_severity || 0,
          daily_notes: latest.daily_notes || ''
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Could not load symptom logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleChange = (key, val) => {
    setSymptoms((prev) => {
      const updated = { ...prev, [key]: val };
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const handleReset = () => {
    const resetState = { ...BLANK_SYMPTOMS, log_date: toLocalIso(new Date()) };
    setSymptoms(resetState);
    setJustSaved(false);
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setJustSaved(false);
    try {
      await api.addSymptomLog(symptoms);
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      setJustSaved(true);
      onShowToast('Symptom entry saved. Dashboard and analytics updated.');
      await loadLogs();
    } catch (err) {
      console.error(err);
      onShowToast(err.message || 'Could not save symptom entry. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteLog = async (id) => {
    try {
      await api.deleteSymptomLog(id);
      setConfirmDeleteId(null);
      onShowToast('Symptom entry deleted.');
      await loadLogs();
    } catch (err) {
      onShowToast(err.message || 'Could not delete symptom entry.', 'error');
    }
  };

  const getAvg = (key) => {
    if (!recentLogs || recentLogs.length === 0) return 0;
    const sum = recentLogs.reduce((acc, l) => acc + (Number(l[key]) || 0), 0);
    return Number((sum / recentLogs.length).toFixed(1));
  };

  const filteredSymptoms =
    activeCategory === 'All'
      ? SYMPTOM_META
      : SYMPTOM_META.filter((s) => s.category === activeCategory);

  if (loading && recentLogs.length === 0) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-pulse" aria-busy="true">
        <div className="h-32 bg-white rounded-3xl border border-slate-200/80" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-96 bg-white rounded-3xl border border-slate-200/80" />
          <div className="lg:col-span-5 h-96 bg-white rounded-3xl border border-slate-200/80" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-700 px-3 py-1 bg-rose-50 rounded-full border border-rose-100">
            Daily Symptom Log
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Symptom Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Rate symptoms from 0 (none) to 10 (severe). Saving for an existing date updates that day&apos;s entry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 sm:flex-none min-h-[44px] px-6 py-2.5 rounded-full bg-teal-700 text-white font-bold text-sm hover:bg-teal-800 transition-all shadow-md flex items-center justify-center gap-2 active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{isSaving ? 'Saving...' : 'Save Entry'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadLogs}
            className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-rose-200 font-bold inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {justSaved && setCurrentRoute && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm">
          <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Symptoms saved for {symptoms.log_date}.</span>
          </div>
          <button
            type="button"
            onClick={() => setCurrentRoute('dashboard')}
            className="min-h-[40px] text-xs font-bold text-emerald-800 bg-white border border-emerald-300 rounded-xl px-4 py-1.5 hover:bg-emerald-100 inline-flex items-center gap-1.5 transition-all"
          >
            <span>View Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Left 7 Cols: Form & Sliders */}
        <form onSubmit={handleSave} className="lg:col-span-7 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Severity Check-in (0-10)</h2>
              <span className="text-xs text-slate-500">0 = None, 10 = Severe</span>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="symptom-log-date" className="text-xs font-bold text-slate-600">
                Date:
              </label>
              <input
                id="symptom-log-date"
                type="date"
                max={toLocalIso(new Date())}
                value={symptoms.log_date}
                onChange={(e) => handleChange('log_date', e.target.value)}
                className="min-h-[40px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          {/* Category Filter Chips */}
          <div role="tablist" aria-label="Filter symptoms by category" className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {filteredSymptoms.map((item) => {
              const val = symptoms[item.key] || 0;
              const sliderId = `sym-${item.key}`;
              return (
                <div key={item.key} className="space-y-2 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <label htmlFor={sliderId} className="text-xs sm:text-sm font-bold text-slate-800 block">
                        {item.label}
                      </label>
                      <p className="text-[11px] text-slate-500">{item.desc}</p>
                    </div>
                    <span className="px-3 py-1 bg-white font-extrabold text-xs text-teal-800 rounded-xl border border-slate-200 shadow-xs shrink-0">
                      {val} / 10
                    </span>
                  </div>

                  <input
                    id={sliderId}
                    type="range"
                    min="0"
                    max="10"
                    value={val}
                    onChange={(e) => handleChange(item.key, Number(e.target.value))}
                    className={`w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer ${item.color}`}
                  />

                  <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                    <span>None (0)</span>
                    <span>Mild (1-3)</span>
                    <span>Moderate (4-6)</span>
                    <span>Severe (7-10)</span>
                  </div>
                </div>
              );
            })}

            {/* Notes */}
            <div className="space-y-2 pt-1">
              <label htmlFor="symptom-notes" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Daily Notes (Optional)
              </label>
              <textarea
                id="symptom-notes"
                rows={3}
                value={symptoms.daily_notes}
                onChange={(e) => handleChange('daily_notes', e.target.value)}
                placeholder="Notes on triggers, meals, sleep, or symptom timing..."
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 resize-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full min-h-[48px] py-3 rounded-2xl bg-teal-700 text-white font-bold text-sm hover:bg-teal-800 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{isSaving ? 'Saving...' : `Save Symptoms for ${symptoms.log_date}`}</span>
            </button>
          </div>
        </form>

        {/* Right 5 Cols: Summary & History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 bg-gradient-to-br from-rose-50 to-pink-50 rounded-3xl border border-rose-200/80 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-rose-600" aria-hidden="true" />
              <span>Symptom Summary</span>
            </div>
            <h2 className="text-base font-bold text-slate-900">
              {recentLogs.length > 0 ? `${recentLogs.length} Daily Logs Recorded` : 'No Entries Yet'}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {recentLogs.length > 0
                ? 'Consistent symptom logging across consecutive days improves pattern detection in the Analytics module.'
                : 'Rate your symptoms on the left and tap Save Entry to build your personal symptom history.'}
            </p>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Average Ratings ({recentLogs.length} {recentLogs.length === 1 ? 'entry' : 'entries'})
            </h2>

            <div className="space-y-3">
              {[
                { key: 'bloating_severity', name: 'Bloating', color: 'bg-rose-500' },
                { key: 'fatigue_severity', name: 'Fatigue', color: 'bg-teal-700' },
                { key: 'acne_severity', name: 'Acne', color: 'bg-amber-500' },
                { key: 'cramps_severity', name: 'Cramps', color: 'bg-red-600' },
                { key: 'hair_fall_severity', name: 'Hair Fall', color: 'bg-emerald-600' },
              ].map((s) => {
                const avg = getAvg(s.key);
                return (
                  <div key={s.key} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{s.name}</span>
                      <span>{avg} / 10</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className={`${s.color} h-full rounded-full transition-all duration-500`} style={{ width: `${avg * 10}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Historical Symptom Logs */}
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Recent History
            </h2>
            <div className="space-y-2 text-xs max-h-80 overflow-y-auto pr-1">
              {recentLogs.length > 0 ? (
                [...recentLogs].reverse().slice(0, 8).map((item) => (
                  <div key={item.id || item.log_date} className="p-3 bg-slate-50 rounded-xl flex justify-between items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSymptoms({
                          log_date: item.log_date || toLocalIso(new Date()),
                          acne_severity: item.acne_severity || 0,
                          hair_fall_severity: item.hair_fall_severity || 0,
                          hirsutism_severity: item.hirsutism_severity || 0,
                          bloating_severity: item.bloating_severity || 0,
                          fatigue_severity: item.fatigue_severity || 0,
                          mood_swings_severity: item.mood_swings_severity || 0,
                          cramps_severity: item.cramps_severity || 0,
                          headaches_severity: item.headaches_severity || 0,
                          daily_notes: item.daily_notes || ''
                        })
                      }
                      className="text-left min-w-0 flex-1 hover:opacity-80"
                    >
                      <div className="font-bold text-slate-800">{item.log_date || 'Entry'}</div>
                      <div className="text-slate-500 text-[11px] truncate">
                        Bloating {item.bloating_severity || 0} | Fatigue {item.fatigue_severity || 0} | Acne {item.acne_severity || 0}
                      </div>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(item.id)}
                          className="px-2.5 py-1.5 bg-rose-600 text-white rounded-lg font-bold text-[11px]"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-slate-600 font-semibold text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete symptom entry for ${item.log_date}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-5 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500">No symptom entries logged yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
