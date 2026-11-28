import React, { useState, useEffect } from 'react';
import { X, Check, Plus, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../services/api';

const SYMPTOMS_LIST = [
  { key: 'bloating_severity', label: 'Bloating' },
  { key: 'fatigue_severity', label: 'Fatigue' },
  { key: 'acne_severity', label: 'Acne' },
  { key: 'cramps_severity', label: 'Cramps' },
  { key: 'mood_swings_severity', label: 'Mood Swings' },
  { key: 'headaches_severity', label: 'Headache' },
  { key: 'hair_fall_severity', label: 'Hair Fall' },
  { key: 'hirsutism_severity', label: 'Excess Hair' },
];

export default function QuickLogModal({ isOpen, onClose, onLogSaved, onShowToast }) {
  const [flowIntensity, setFlowIntensity] = useState('None');
  const [cycleLength, setCycleLength] = useState(28);
  const [periodDuration, setPeriodDuration] = useState(5);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [symptomSeverities, setSymptomSeverities] = useState({});
  const [cervicalMucus, setCervicalMucus] = useState('Dry / None');
  const [sleepHours, setSleepHours] = useState(7.5);
  const [waterLiters, setWaterLiters] = useState(2.0);
  const [stressLevel, setStressLevel] = useState(4);
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const toggleSymptom = (symKey) => {
    if (selectedSymptoms.includes(symKey)) {
      setSelectedSymptoms(selectedSymptoms.filter((s) => s !== symKey));
      const updated = { ...symptomSeverities };
      delete updated[symKey];
      setSymptomSeverities(updated);
    } else {
      setSelectedSymptoms([...selectedSymptoms, symKey]);
      setSymptomSeverities({ ...symptomSeverities, [symKey]: 5 });
    }
  };

  const handleSeverityChange = (symKey, val) => {
    setSymptomSeverities({ ...symptomSeverities, [symKey]: Number(val) });
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setErrorMsg('');
    try {
      const d = new Date();
      const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

      if (flowIntensity !== 'None') {
        await api.addCycleLog({
          start_date: todayStr,
          flow_intensity: flowIntensity,
          cycle_length: Number(cycleLength) || 28,
          period_duration: Number(periodDuration) || 5,
          cervical_mucus: cervicalMucus,
          notes: notes
        });
      }

      const symptomPayload = {
        log_date: todayStr,
        bloating_severity: 0,
        fatigue_severity: 0,
        acne_severity: 0,
        cramps_severity: 0,
        mood_swings_severity: 0,
        headaches_severity: 0,
        hair_fall_severity: 0,
        hirsutism_severity: 0,
        daily_notes: notes
      };
      selectedSymptoms.forEach((key) => {
        symptomPayload[key] = symptomSeverities[key] || 5;
      });
      await api.addSymptomLog(symptomPayload);

      await api.addLifestyleLog({
        log_date: todayStr,
        sleep_hours: Number(sleepHours) || 0,
        water_liters: Number(waterLiters) || 0,
        stress_level: Number(stressLevel) || 4,
      });

      onShowToast('Daily health logs saved. Dashboard analytics updated.');
      setSelectedSymptoms([]);
      setSymptomSeverities({});
      setFlowIntensity('None');
      setNotes('');
      if (onLogSaved) onLogSaved();
      onClose();
    } catch (err) {
      console.error(err);
      const message = err?.message || 'Could not save daily stats. Please try again.';
      setErrorMsg(message);
      if (onShowToast) onShowToast(message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-log-title"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl border border-slate-100 relative max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <div>
            <h2 id="quick-log-title" className="text-lg font-bold text-slate-800">
              Log Daily Health Stats
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick log dialog"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Flow Intensity */}
          <div>
            <span className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
              Period / Flow Intensity
            </span>
            <div className="grid grid-cols-4 gap-2">
              {['None', 'Light', 'Medium', 'Heavy'].map((flow) => {
                const isSelected = flowIntensity === flow;
                return (
                  <button
                    key={flow}
                    type="button"
                    onClick={() => setFlowIntensity(flow)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {flow}
                  </button>
                );
              })}
            </div>

            {flowIntensity !== 'None' && (
              <div className="mt-3 p-3.5 bg-rose-50/70 rounded-2xl border border-rose-100 grid grid-cols-2 gap-3 animate-fadeIn">
                <div>
                  <label htmlFor="quick-period-days" className="block text-[11px] font-bold text-rose-800 mb-1">
                    Bleeding Days
                  </label>
                  <input
                    id="quick-period-days"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="14"
                    value={periodDuration}
                    onChange={(e) => setPeriodDuration(Number(e.target.value))}
                    className="femora-input bg-white border-rose-200 px-3 py-1.5 font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor="quick-cycle-len" className="block text-[11px] font-bold text-rose-800 mb-1">
                    Cycle Length (Days)
                  </label>
                  <input
                    id="quick-cycle-len"
                    type="number"
                    inputMode="numeric"
                    min="15"
                    max="120"
                    value={cycleLength}
                    onChange={(e) => setCycleLength(Number(e.target.value))}
                    className="femora-input bg-white border-rose-200 px-3 py-1.5 font-semibold"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Symptoms Selection */}
          <div>
            <span className="femora-label mb-2 text-slate-600">
              Physical &amp; Mood Symptoms
            </span>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS_LIST.map((sym) => {
                const isSelected = selectedSymptoms.includes(sym.key);
                return (
                  <button
                    key={sym.key}
                    type="button"
                    onClick={() => toggleSymptom(sym.key)}
                    aria-pressed={isSelected}
                    className={`femora-chip ${
                      isSelected
                        ? 'bg-teal-50 border-teal-600 text-teal-800 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 font-medium'
                    }`}
                  >
                    {isSelected ? (
                      <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    )}
                    <span>{sym.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedSymptoms.length > 0 && (
              <div className="mt-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Rate Intensity (1-10)
                </div>
                {selectedSymptoms.map((symKey) => {
                  const symMeta = SYMPTOMS_LIST.find((s) => s.key === symKey);
                  const sliderId = `quick-slider-${symKey}`;
                  return (
                    <div key={symKey} className="flex items-center justify-between gap-3 text-xs">
                      <label htmlFor={sliderId} className="font-semibold text-slate-700 w-24 shrink-0">
                        {symMeta?.label || symKey}
                      </label>
                      <div className="w-full min-h-[44px] flex items-center">
                        <input
                          id={sliderId}
                          type="range"
                          min="1"
                          max="10"
                          value={symptomSeverities[symKey] || 5}
                          onChange={(e) => handleSeverityChange(symKey, e.target.value)}
                          className="w-full cursor-pointer"
                        />
                      </div>
                      <span className="font-bold text-teal-800 w-10 text-right shrink-0 tabular-nums">
                        {symptomSeverities[symKey] || 5}/10
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Lifestyle Quick Track */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <label htmlFor="quick-sleep" className="text-[11px] font-bold text-slate-600 block mb-1">
                Sleep (Hours)
              </label>
              <input
                id="quick-sleep"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                max="16"
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                className="femora-input bg-white px-2.5 py-1.5 font-bold"
              />
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <label htmlFor="quick-water" className="text-[11px] font-bold text-slate-600 block mb-1">
                Water (Liters)
              </label>
              <input
                id="quick-water"
                type="number"
                inputMode="decimal"
                step="0.25"
                min="0"
                max="8"
                value={waterLiters}
                onChange={(e) => setWaterLiters(e.target.value)}
                className="femora-input bg-white px-2.5 py-1.5 font-bold"
              />
            </div>
          </div>

          {/* Stress Level */}
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <div className="flex justify-between items-center text-xs">
              <label htmlFor="quick-stress" className="font-bold text-slate-600 uppercase tracking-wider">
                Stress Level
              </label>
              <span className="font-bold text-teal-800 tabular-nums">{stressLevel} / 10</span>
            </div>
            <div className="min-h-[44px] flex items-center">
              <input
                id="quick-stress"
                type="range"
                min="1"
                max="10"
                value={stressLevel}
                onChange={(e) => setStressLevel(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>

          {/* Cervical Mucus */}
          <div>
            <label htmlFor="quick-mucus" className="femora-label mb-2 text-slate-600">
              Cervical Mucus Observation
            </label>
            <select
              id="quick-mucus"
              value={cervicalMucus}
              onChange={(e) => setCervicalMucus(e.target.value)}
              className="femora-select font-medium text-slate-700 cursor-pointer"
            >
              <option value="Dry / None">Dry / None</option>
              <option value="Sticky">Sticky</option>
              <option value="Creamy">Creamy</option>
              <option value="Egg White">Egg White</option>
            </select>
          </div>

          {/* Daily Notes */}
          <div>
            <label htmlFor="quick-notes" className="femora-label mb-2 text-slate-600">
              Daily Notes
            </label>
            <textarea
              id="quick-notes"
              rows={2}
              placeholder="Optional notes about meals, activity, or symptoms..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="femora-textarea text-slate-700"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 pb-[env(safe-area-inset-bottom)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="femora-btn-secondary femora-btn-sm border-transparent text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="femora-btn-primary femora-btn-sm px-6"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
              <span>Save Daily Logs</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
