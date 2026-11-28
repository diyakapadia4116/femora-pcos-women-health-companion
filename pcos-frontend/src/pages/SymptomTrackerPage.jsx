import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Trash2,
  Sparkles,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { api, toLocalIso } from '../services/api';
import StickyActionBar from '../components/StickyActionBar';
import PageContainer from '../components/PageContainer';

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
  const tabRefs = useRef([]);

  const selectCategory = (cat, index) => {
    setActiveCategory(cat);
    const btn = tabRefs.current[index];
    btn?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  };

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % CATEGORIES.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + CATEGORIES.length) % CATEGORIES.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = CATEGORIES.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      selectCategory(CATEGORIES[nextIdx], nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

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
      <PageContainer className="animate-pulse">
        <div aria-busy="true" className="space-y-6">
          <div className="h-32 bg-white rounded-3xl border border-slate-200/80" />
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-7 h-96 bg-white rounded-3xl border border-slate-200/80" />
            <div className="xl:col-span-5 h-96 bg-white rounded-3xl border border-slate-200/80" />
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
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
            className="femora-btn-secondary femora-btn-sm bg-slate-100 border-transparent hover:bg-slate-200 px-4"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            aria-busy={isSaving}
            className="flex-1 sm:flex-none femora-btn-primary px-6"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>Save Entry</span>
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
        {/* Left 7 Cols: Form & Sliders */}
        <form onSubmit={handleSave} className="xl:col-span-7 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Severity Check-in (0-10)</h2>
              <span className="text-xs text-slate-500">0 = None, 10 = Severe</span>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="symptom-log-date" className="text-xs font-bold text-slate-600 shrink-0">
                Date:
              </label>
              <input
                id="symptom-log-date"
                type="date"
                max={toLocalIso(new Date())}
                value={symptoms.log_date}
                onChange={(e) => handleChange('log_date', e.target.value)}
                className="femora-input sm:w-auto font-semibold"
              />
            </div>
          </div>

          {/* Category Filter Chips: single-row horizontal scroller on phones, wraps from sm+ */}
          <div
            role="tablist"
            aria-label="Filter symptoms by category"
            className="flex gap-2 overflow-x-auto snap-x snap-mandatory -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {CATEGORIES.map((cat, idx) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  ref={(el) => { tabRefs.current[idx] = el; }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => selectCategory(cat, idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`shrink-0 snap-start femora-chip font-bold ${
                    active
                      ? 'bg-teal-700 border-teal-700 text-white shadow-xs'
                      : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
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
                <div key={item.key} className="space-y-1.5 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                  <div className="flex justify-between items-start gap-3">
                    <div className="min-w-0">
                      <label htmlFor={sliderId} className="text-xs sm:text-sm font-bold text-slate-800 block">
                        {item.label}
                      </label>
                      <p className="text-[11px] text-slate-500">{item.desc}</p>
                    </div>
                    <span className="px-3 py-1 bg-white font-extrabold text-xs text-teal-800 rounded-xl border border-slate-200 shadow-xs shrink-0 min-w-[3.5rem] text-center tabular-nums">
                      {val} / 10
                    </span>
                  </div>

                  <div className="min-h-[44px] flex items-center">
                    <input
                      id={sliderId}
                      type="range"
                      min="0"
                      max="10"
                      value={val}
                      onChange={(e) => handleChange(item.key, Number(e.target.value))}
                      className="w-full cursor-pointer"
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-500 font-medium">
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
              <label htmlFor="symptom-notes" className="femora-label mb-0">
                Daily Notes (Optional)
              </label>
              <textarea
                id="symptom-notes"
                rows={3}
                value={symptoms.daily_notes}
                onChange={(e) => handleChange('daily_notes', e.target.value)}
                placeholder="Notes on triggers, meals, sleep, or symptom timing..."
                className="femora-textarea rounded-2xl"
              />
            </div>

            <StickyActionBar variant="card">
              <button
                type="submit"
                disabled={isSaving}
                aria-busy={isSaving}
                className="femora-btn-primary femora-btn-block min-h-[48px] rounded-2xl"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>Save Symptoms for {symptoms.log_date}</span>
              </button>
            </StickyActionBar>

            {justSaved && setCurrentRoute && (
              <div role="status" className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm animate-fadeIn">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs sm:text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Symptoms saved for {symptoms.log_date}.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentRoute('dashboard')}
                  className="femora-btn-secondary femora-btn-sm rounded-xl text-emerald-800 border-emerald-300 hover:bg-emerald-100 px-4"
                >
                  <span>View Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Right 5 Cols: Summary & History */}
        <div className="xl:col-span-5 space-y-6 min-w-0">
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
            <div className="space-y-2 text-xs max-h-[min(20rem,60dvh)] overflow-y-auto pr-1">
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
                        aria-label={`Delete symptom entry for ${item.log_date}`}
                        className="femora-btn-icon hover:text-rose-600 hover:bg-rose-50 shrink-0"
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
    </PageContainer>
  );
}
