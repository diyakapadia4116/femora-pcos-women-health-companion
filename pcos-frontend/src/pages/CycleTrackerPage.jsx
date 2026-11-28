import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Plus,
  Save,
  Trash2,
  Edit3,
  Calendar as CalendarIcon,
  AlertCircle,
  RefreshCw,
  X,
  Loader2
} from 'lucide-react';
import { api, parseLocalIso, toLocalIso } from '../services/api';
import StickyActionBar from '../components/StickyActionBar';
import PageContainer from '../components/PageContainer';
import PageSkeleton from '../components/PageSkeleton';

export default function CycleTrackerPage({ onShowToast }) {
  const [cycleData, setCycleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showLogForm, setShowLogForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedDayInfo, setSelectedDayInfo] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const inspectorRef = useRef(null);
  const inspectorHeadingRef = useRef(null);
  const logFormRef = useRef(null);
  const startDateInputRef = useRef(null);

  const [viewDate, setViewDate] = useState(() => new Date());

  const [newLog, setNewLog] = useState({
    start_date: '',
    period_duration: 5,
    cycle_length: 21,
    flow_intensity: 'Medium',
    cervical_mucus: 'Dry / None',
    notes: ''
  });

  const loadCycleData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const data = await api.getCycleLogs();
      setCycleData(data);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Unable to load cycle history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCycleData();
  }, [loadCycleData]);

  const focusLogForm = () => {
    window.requestAnimationFrame(() => {
      logFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      startDateInputRef.current?.focus({ preventScroll: true });
    });
  };

  const handleStartNewLog = (prefillDate = null) => {
    setEditingId(null);
    setConfirmDeleteId(null);
    const recentEntry = cycleData?.history?.[0];
    const defaultDuration = Number(recentEntry?.period_duration || recentEntry?.duration) || 5;
    const defaultCycleLen = Number(recentEntry?.cycle_length || recentEntry?.length) || 21;
    setNewLog({
      start_date: prefillDate || toLocalIso(new Date()),
      period_duration: defaultDuration,
      cycle_length: defaultCycleLen,
      flow_intensity: 'Medium',
      cervical_mucus: 'Dry / None',
      notes: ''
    });
    setShowLogForm(true);
    if (prefillDate) {
      const d = parseLocalIso(prefillDate);
      if (d) setViewDate(new Date(d.getFullYear(), d.getMonth(), 1));
    }
    focusLogForm();
  };

  const handleStartEditLog = (log) => {
    setEditingId(log.id);
    setConfirmDeleteId(null);
    setNewLog({
      start_date: log.start_date,
      period_duration: Number(log.period_duration || log.duration) || 5,
      cycle_length: Number(log.cycle_length || log.length) || 21,
      flow_intensity: log.flow_intensity || log.flow || 'Medium',
      cervical_mucus: log.cervical_mucus || 'Dry / None',
      notes: log.notes || ''
    });
    setShowLogForm(true);
    const d = parseLocalIso(log.start_date);
    if (d) setViewDate(new Date(d.getFullYear(), d.getMonth(), 1));
    focusLogForm();
  };

  const handleSaveCycle = async (e) => {
    e.preventDefault();
    if (!newLog.start_date) {
      onShowToast('Please select a period start date.', 'error');
      return;
    }
    setIsSaving(true);
    try {
      const rawDuration = Number(newLog.period_duration);
      const rawCycleLen = Number(newLog.cycle_length);
      const duration = Math.max(1, Math.min(30, Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 5));
      const cycleLen = Math.max(7, Math.min(180, Number.isFinite(rawCycleLen) && rawCycleLen > 0 ? rawCycleLen : 21));
      const payload = {
        ...newLog,
        cycle_length: cycleLen,
        period_duration: duration
      };
      if (editingId) {
        await api.updateCycleLog(editingId, payload);
        onShowToast('Cycle entry updated. Calendar estimates refreshed.');
      } else {
        await api.addCycleLog(payload);
        onShowToast('Period log saved. Calendar updated.');
      }
      setShowLogForm(false);
      setEditingId(null);
      await loadCycleData();
      setSelectedDayInfo(null);
    } catch (err) {
      console.error(err);
      onShowToast(err.message || 'Could not save cycle entry. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCycle = async (id) => {
    try {
      await api.deleteCycleLog(id);
      onShowToast('Period entry removed.');
      setConfirmDeleteId(null);
      if (editingId === id) {
        setShowLogForm(false);
        setEditingId(null);
      }
      await loadCycleData();
      setSelectedDayInfo(null);
    } catch (err) {
      console.error(err);
      onShowToast(err.message || 'Could not delete period entry.', 'error');
    }
  };

  const handleClearAllLogs = async () => {
    try {
      await api.clearAllCycleLogs();
      setConfirmClearAll(false);
      setShowLogForm(false);
      setEditingId(null);
      setSelectedDayInfo(null);
      onShowToast('All recorded period logs cleared.');
      await loadCycleData();
    } catch (err) {
      console.error(err);
      onShowToast(err.message || 'Could not clear cycle history.', 'error');
    }
  };

  const c = cycleData || {
    has_data: false,
    current_cycle_day: 0,
    current_phase: 'Awaiting First Period Date',
    predicted_cycle_length: 21,
    total_cycle_length: 26,
    regularity_status: 'No cycles recorded yet',
    next_period_estimate: 'Log start date to estimate',
    ovulation_window: 'Log start date to estimate',
    history: []
  };

  const historyList = c.history || [];
  const hasData = Boolean(c.has_data && historyList.length > 0);

  const prevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  const nextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  const jumpToToday = () => setViewDate(new Date());

  const calendarData = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const dateMap = {};

    let activeLogs = [...historyList];
    if (showLogForm && newLog.start_date) {
      const previewEntry = {
        id: editingId || 'preview',
        start_date: newLog.start_date,
        period_duration: Number(newLog.period_duration) || 5,
        cycle_length: Number(newLog.cycle_length) || 21,
        flow: newLog.flow_intensity || 'Medium',
        cervical_mucus: newLog.cervical_mucus,
        notes: newLog.notes,
        isPreview: !editingId
      };
      activeLogs = editingId
        ? activeLogs.map((l) => (l.id === editingId ? { ...l, ...previewEntry } : l))
        : [previewEntry, ...activeLogs];
    }

    activeLogs.forEach((log) => {
      if (!log.start_date) return;
      const start = parseLocalIso(log.start_date);
      if (!start) return;
      const duration = Math.max(1, Math.min(30, Number(log.period_duration || log.duration) || 5));
      for (let i = 0; i < duration; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        const iso = toLocalIso(d);
        dateMap[iso] = {
          type: 'period',
          isPeriodStart: i === 0,
          periodDay: i + 1,
          flow: log.flow || log.flow_intensity || 'Medium',
          mucus: log.cervical_mucus,
          notes: log.notes,
          logId: log.id,
          isPreview: log.isPreview,
          rawLog: log
        };
      }
    });

    const validLogs = activeLogs.filter((l) => l.start_date && parseLocalIso(l.start_date));
    if (validLogs.length > 0) {
      const sorted = [...validLogs].sort((a, b) => parseLocalIso(b.start_date) - parseLocalIso(a.start_date));
      const latest = sorted[0];
      const latestStart = parseLocalIso(latest.start_date);
      const rawLen = Number(latest.cycle_length || latest.length);
      const rawDur = Number(latest.period_duration || latest.duration);
      const gapLen = Math.max(7, Math.min(180, Number.isFinite(rawLen) && rawLen > 0 ? rawLen : 21));
      const duration = Math.max(1, Math.min(30, Number.isFinite(rawDur) && rawDur > 0 ? rawDur : 5));
      const repeatSpan = duration + gapLen;

      for (let cycleNum = 1; cycleNum <= 10; cycleNum++) {
        const futureStart = new Date(
          latestStart.getFullYear(),
          latestStart.getMonth(),
          latestStart.getDate() + cycleNum * repeatSpan
        );
        for (let i = 0; i < duration; i++) {
          const d = new Date(futureStart.getFullYear(), futureStart.getMonth(), futureStart.getDate() + i);
          const iso = toLocalIso(d);
          if (!dateMap[iso]) {
            dateMap[iso] = {
              type: 'predicted_period',
              isPeriodStart: i === 0,
              periodDay: i + 1,
              cycleNumber: cycleNum
            };
          }
        }
      }
    }

    return { year, month, firstDayIndex, totalDays, dateMap };
  }, [viewDate, historyList, showLogForm, newLog, editingId]);

  const monthName = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const todayIso = toLocalIso(new Date());

  const handleDayClick = (dayNumber) => {
    const d = new Date(calendarData.year, calendarData.month, dayNumber);
    const iso = toLocalIso(d);
    const info = calendarData.dateMap[iso];
    setSelectedDayInfo({
      dayNumber,
      dateObj: d,
      iso,
      formatted: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }),
      status: info || { type: 'normal' }
    });
    if (window.innerWidth < 1280) {
      window.requestAnimationFrame(() => {
        inspectorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        inspectorHeadingRef.current?.focus({ preventScroll: true });
      });
    }
  };

  if (loading && !cycleData) {
    return <PageSkeleton variant="cycle" />;
  }

  return (
    <PageContainer>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700 px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
            Cycle History &amp; Estimates
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Cycle Tracker &amp; Period Calendar
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Record bleeding dates and cycle lengths to view estimated upcoming periods and phase shifts. Estimates reflect logged history and are not diagnostic.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (showLogForm && !editingId ? setShowLogForm(false) : handleStartNewLog())}
          className="femora-btn-primary femora-btn-block sm:w-auto shrink-0"
        >
          {showLogForm && !editingId ? (
            <>
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Log Period Dates</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-800">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadCycleData}
            className="femora-btn-secondary femora-btn-sm rounded-lg border-rose-200 text-rose-800 hover:bg-rose-100 px-3 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* In-Page Period Logger / Editor Form */}
      {showLogForm && (
        <form ref={logFormRef} onSubmit={handleSaveCycle} className="bg-white p-5 sm:p-8 rounded-3xl border-2 border-teal-500/80 shadow-xl space-y-6 animate-fadeIn">
          <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 bg-teal-50 text-teal-700 rounded-xl shrink-0">
                {editingId ? <Edit3 className="w-5 h-5" aria-hidden="true" /> : <Plus className="w-5 h-5" aria-hidden="true" />}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? 'Edit Menstrual Cycle Entry' : 'Record Menstrual Cycle Entry'}
                </h2>
                <p className="text-xs text-slate-500">
                  {editingId
                    ? 'Updating details recalculates your calendar estimates.'
                    : 'Enter period start date and cycle length to highlight dates on the calendar.'}
                </p>
              </div>
            </div>

            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-200 shrink-0">
              Live Calendar Preview
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div>
              <label htmlFor="cycle-start-date" className="femora-label normal-case tracking-normal">
                Period Start Date <span className="text-rose-500">*</span>
              </label>
              <input
                ref={startDateInputRef}
                id="cycle-start-date"
                type="date"
                required
                enterKeyHint="next"
                value={newLog.start_date}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewLog({ ...newLog, start_date: val });
                  if (val) {
                    const d = parseLocalIso(val);
                    if (d) setViewDate(new Date(d.getFullYear(), d.getMonth(), 1));
                  }
                }}
                className="femora-input font-semibold"
              />
            </div>

            <div>
              <label htmlFor="cycle-bleeding-days" className="femora-label normal-case tracking-normal">
                Bleeding Duration (Days)
              </label>
              <input
                id="cycle-bleeding-days"
                type="number"
                inputMode="numeric"
                enterKeyHint="next"
                min="1"
                max="30"
                value={newLog.period_duration}
                onChange={(e) =>
                  setNewLog({
                    ...newLog,
                    period_duration: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                onBlur={() => {
                  const n = Number(newLog.period_duration);
                  if (!n || n < 1) setNewLog((prev) => ({ ...prev, period_duration: 5 }));
                  else if (n > 30) setNewLog((prev) => ({ ...prev, period_duration: 30 }));
                }}
                className="femora-input font-semibold"
              />
            </div>

            <div>
              <label htmlFor="cycle-length-days" className="femora-label normal-case tracking-normal">
                Gap Between Periods (Days)
              </label>
              <input
                id="cycle-length-days"
                type="number"
                inputMode="numeric"
                enterKeyHint="next"
                min="7"
                max="180"
                value={newLog.cycle_length}
                onChange={(e) =>
                  setNewLog({
                    ...newLog,
                    cycle_length: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                onBlur={() => {
                  const n = Number(newLog.cycle_length);
                  if (!n || n < 7) setNewLog((prev) => ({ ...prev, cycle_length: 21 }));
                  else if (n > 180) setNewLog((prev) => ({ ...prev, cycle_length: 180 }));
                }}
                className="femora-input font-semibold"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Days counted from the day after bleeding stops.
              </span>
            </div>

            <div>
              <label htmlFor="cycle-flow" className="femora-label normal-case tracking-normal">
                Flow Intensity
              </label>
              <select
                id="cycle-flow"
                value={newLog.flow_intensity}
                onChange={(e) => setNewLog({ ...newLog, flow_intensity: e.target.value })}
                className="femora-select font-semibold cursor-pointer"
              >
                <option value="Light">Light / Spotting</option>
                <option value="Medium">Medium Flow</option>
                <option value="Heavy">Heavy Flow</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cycle-mucus" className="femora-label normal-case tracking-normal">
                Cervical Mucus
              </label>
              <select
                id="cycle-mucus"
                value={newLog.cervical_mucus}
                onChange={(e) => setNewLog({ ...newLog, cervical_mucus: e.target.value })}
                className="femora-select font-semibold cursor-pointer"
              >
                <option value="Dry / None">Dry / None</option>
                <option value="Sticky">Sticky</option>
                <option value="Creamy">Creamy</option>
                <option value="Egg White">Egg White</option>
              </select>
            </div>
            <div>
              <label htmlFor="cycle-notes" className="femora-label normal-case tracking-normal">
                Cycle Notes (Optional)
              </label>
              <input
                id="cycle-notes"
                type="text"
                enterKeyHint="done"
                placeholder="e.g., Cramping on day 1, fatigue"
                value={newLog.notes}
                onChange={(e) => setNewLog({ ...newLog, notes: e.target.value })}
                className="femora-input"
              />
            </div>
          </div>

          {newLog.start_date && newLog.start_date > todayIso && (
            <div className="p-3 rounded-2xl bg-teal-50/70 border border-teal-200 text-xs text-teal-900">
              Upcoming date selected: this entry is saved as a scheduled future period. Today&apos;s active cycle day uses your most recent started period.
            </div>
          )}

          <StickyActionBar variant="card" className="pt-2">
            <div className="flex flex-wrap justify-between items-center gap-3">
              {editingId ? (
                <button
                  type="button"
                  onClick={() => handleDeleteCycle(editingId)}
                  className="femora-btn-danger femora-btn-sm px-3"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Delete this entry</span>
                </button>
              ) : <div className="hidden sm:block" />}

              <div className="flex flex-col-reverse sm:flex-row gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setShowLogForm(false);
                    setEditingId(null);
                  }}
                  className="femora-btn-secondary femora-btn-sm femora-btn-block sm:w-auto px-5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !newLog.start_date}
                  aria-busy={isSaving}
                  className="femora-btn-primary femora-btn-sm femora-btn-block sm:w-auto px-6"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{editingId ? 'Update Entry' : 'Save Entry'}</span>
                </button>
              </div>
            </div>
          </StickyActionBar>
        </form>
      )}

      {/* 3 Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="text-xs font-bold text-teal-700 uppercase tracking-wider">Current Cycle Day</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {hasData
              ? (c.current_cycle_day > 0 ? `Day ${c.current_cycle_day}` : 'Upcoming')
              : 'Not Logged'}
          </div>
          <div className="text-xs font-semibold text-teal-600">{c.current_phase}</div>
          <p className="text-[11px] text-slate-500">
            {hasData
              ? (c.current_cycle_day > 0
                  ? `Estimated next period: ${c.next_period_estimate}`
                  : `Scheduled start: ${c.next_period_estimate}. Log a past period to see today's cycle day.`)
              : 'Log your period start date to begin.'}
          </p>
        </div>

        <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="text-xs font-bold text-pink-700 uppercase tracking-wider">Period Duration</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {hasData ? `${c.active_period_duration || historyList[0]?.period_duration || historyList[0]?.duration || 5} Days` : 'Not Logged'}
          </div>
          <div className="text-xs font-semibold text-pink-600">
            {hasData ? 'Latest logged bleeding length' : 'Awaiting period date'}
          </div>
          <p className="text-[11px] text-slate-500">
            {hasData ? `Estimated fertile window: ${c.ovulation_window}` : 'Enter bleeding duration when logging.'}
          </p>
        </div>

        <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">Gap Between Periods</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {hasData ? `${c.active_cycle_length || c.predicted_cycle_length || 21} Days` : '21 Days'}
          </div>
          <div className="text-xs font-semibold text-slate-600">{c.regularity_status}</div>
          <p className="text-[11px] text-slate-500">
            {hasData
              ? `Total cycle span: ${c.total_cycle_length || ((c.active_period_duration || 5) + (c.active_cycle_length || 21))} days (${historyList.length} logged).`
              : 'Counted from the day after period ends.'}
          </p>
        </div>
      </div>

      {/* Main Interactive Calendar + History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
        {/* Left 7 Cols: Calendar */}
        <div className="xl:col-span-7 bg-white p-3 sm:p-6 xl:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5 min-w-0">
          <div className="flex flex-wrap justify-between items-center gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-2xl shrink-0">
                <CalendarIcon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{monthName}</h2>
                <p className="text-xs text-slate-500">
                  Tap any day to inspect or log a period start date
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={jumpToToday}
                className="min-h-[44px] px-3.5 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-xl transition-colors cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
            {[
              { short: 'S', full: 'Sun' },
              { short: 'M', full: 'Mon' },
              { short: 'T', full: 'Tue' },
              { short: 'W', full: 'Wed' },
              { short: 'T', full: 'Thu' },
              { short: 'F', full: 'Fri' },
              { short: 'S', full: 'Sat' }
            ].map((d, i) => (
              <div key={i} className="py-1">
                <span className="sm:hidden">{d.short}</span>
                <span className="hidden sm:inline">{d.full}</span>
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {Array.from({ length: calendarData.firstDayIndex }).map((_, i) => (
              <div key={`blank-${i}`} className="min-h-[44px] sm:h-16 rounded-xl sm:rounded-2xl bg-slate-50/50" />
            ))}

            {Array.from({ length: calendarData.totalDays }, (_, i) => i + 1).map((day) => {
              const d = new Date(calendarData.year, calendarData.month, day);
              const iso = toLocalIso(d);
              const isToday = iso === todayIso;
              const info = calendarData.dateMap[iso];
              const isSelected = selectedDayInfo && selectedDayInfo.iso === iso;

              const isPeriod = info && info.type === 'period';
              const isPredicted = info && info.type === 'predicted_period';
              const isPreview = info && info.isPreview;

              let cellStyle = 'bg-white hover:bg-slate-50 border border-slate-100 text-slate-700';

              if (isPeriod) {
                cellStyle = isPreview
                  ? 'bg-pink-100 text-pink-900 font-bold border-2 border-pink-300 shadow-xs ring-2 ring-teal-400'
                  : 'bg-pink-100 text-pink-900 font-bold border border-pink-300 shadow-xs hover:bg-pink-200/80';
              } else if (isPredicted) {
                cellStyle = 'bg-pink-50 text-pink-700 font-semibold border border-dashed border-pink-300 hover:bg-pink-100/60';
              }

              if (isToday) {
                cellStyle += ' ring-2 ring-teal-600 font-extrabold';
              }
              if (isSelected) {
                cellStyle += ' ring-2 ring-slate-900 z-10';
              }

              return (
                <button
                  key={`day-${day}`}
                  type="button"
                  onClick={() => handleDayClick(day)}
                  aria-label={`${monthName} ${day}${isPeriod ? ', logged period day' : isPredicted ? ', estimated period day' : ''}`}
                  className={`min-h-[44px] sm:h-16 flex flex-col items-center justify-between p-1 sm:p-1.5 rounded-xl sm:rounded-2xl text-xs transition-all cursor-pointer relative ${cellStyle}`}
                >
                  <div className="w-full flex justify-between items-center">
                    <span className="text-[11px] sm:text-xs font-bold leading-none">{day}</span>
                    {isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-600 shrink-0" aria-hidden="true" />
                    )}
                  </div>

                  {/* Mobile compact dot indicator, Desktop full badge */}
                  <div className="w-full flex justify-center pb-0.5 overflow-hidden">
                    {isPeriod && (
                      <>
                        <span className="sm:hidden w-2 h-2 rounded-full bg-pink-600" aria-hidden="true" />
                        <span className="hidden sm:inline-flex items-center gap-0.5 max-w-full text-[11px] font-bold text-pink-700 whitespace-nowrap truncate">
                          <Droplet className="w-3 h-3 fill-pink-500 text-pink-500 shrink-0" aria-hidden="true" />
                          <span className="truncate">{isPreview ? 'Preview' : 'Period'}</span>
                        </span>
                      </>
                    )}
                    {isPredicted && (
                      <>
                        <span className="sm:hidden w-2 h-2 rounded-full border border-pink-500 bg-pink-200" aria-hidden="true" />
                        <span className="hidden sm:inline text-[11px] font-bold text-pink-600 whitespace-nowrap">
                          Est.
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Day Inspector */}
          {selectedDayInfo && (
            <div ref={inspectorRef} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 animate-fadeIn">
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <h3
                    ref={inspectorHeadingRef}
                    tabIndex={-1}
                    className="text-xs font-bold uppercase tracking-wider text-slate-500 outline-none"
                  >
                    Selected Date
                  </h3>
                  <div className="text-sm font-extrabold text-slate-900 mt-0.5 break-words">
                    {selectedDayInfo.formatted}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDayInfo(null)}
                  aria-label="Close day details"
                  className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-200/60"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {selectedDayInfo.status.type === 'period' ? (
                <div className="p-3 bg-pink-50 rounded-xl border border-pink-200 text-xs space-y-2">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div className="flex items-center gap-1.5 text-pink-800 font-bold">
                      <Droplet className="w-4 h-4 fill-pink-500 text-pink-500" aria-hidden="true" />
                      <span>Logged Period Day {selectedDayInfo.status.periodDay}</span>
                    </div>
                    {selectedDayInfo.status.rawLog && (
                      <button
                        type="button"
                        onClick={() => handleStartEditLog(selectedDayInfo.status.rawLog)}
                        className="femora-btn-secondary femora-btn-sm rounded-lg px-3 py-1 bg-white hover:bg-pink-100 text-pink-800 border-pink-300"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit Entry</span>
                      </button>
                    )}
                  </div>
                  <p className="text-pink-800">
                    Flow: <strong>{selectedDayInfo.status.flow}</strong>
                    {selectedDayInfo.status.mucus ? ` | Mucus: ${selectedDayInfo.status.mucus}` : ''}
                  </p>
                  {selectedDayInfo.status.notes && (
                    <p className="text-slate-600 italic">Notes: &ldquo;{selectedDayInfo.status.notes}&rdquo;</p>
                  )}
                </div>
              ) : selectedDayInfo.status.type === 'predicted_period' ? (
                <div className="p-3 bg-pink-50/80 rounded-xl border border-dashed border-pink-300 text-xs">
                  <div className="font-bold text-pink-800">
                    Estimated Period (Cycle Estimate {selectedDayInfo.status.cycleNumber}, Day {selectedDayInfo.status.periodDay})
                  </div>
                  <p className="text-pink-700 mt-0.5">
                    Estimated from your logged average cycle interval. Log actual dates when your period starts to refine estimates.
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <span>No period logged on this date.</span>
                  <button
                    type="button"
                    onClick={() => handleStartNewLog(selectedDayInfo.iso)}
                    className="min-h-[44px] px-4 py-2 bg-teal-700 text-white font-bold rounded-xl hover:bg-teal-800 transition-all cursor-pointer shrink-0 flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Log Period Starting Here</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Persistent Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-md bg-pink-100 border border-pink-300 inline-flex items-center justify-center" aria-hidden="true">
                <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-pink-600" />
              </span>
              <span className="text-slate-700 font-semibold">Logged Period</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-md bg-pink-50 border border-dashed border-pink-300 inline-flex items-center justify-center" aria-hidden="true">
                <span className="sm:hidden w-1.5 h-1.5 rounded-full border border-pink-500 bg-pink-200" />
              </span>
              <span className="text-slate-700 font-semibold">Estimated Period</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-md border-2 border-teal-600 bg-teal-50 inline-flex items-center justify-center" aria-hidden="true" />
              <span className="text-slate-700 font-semibold">Today</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-md border-2 border-slate-900 bg-white inline-flex items-center justify-center" aria-hidden="true" />
              <span className="text-slate-700 font-semibold">Selected</span>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Phases & Period History */}
        <div className="xl:col-span-5 space-y-6 min-w-0">
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>Hormonal Phases Overview</span>
            </h2>

            <div className="space-y-3">
              {[
                {
                  name: '1. Menstrual Phase',
                  desc: 'Shedding of the uterine lining. Prioritize rest, hydration, and iron-containing meals.',
                  active: hasData && c.current_phase === 'Menstrual Phase',
                  color: 'border-l-rose-500 bg-rose-50/40'
                },
                {
                  name: '2. Follicular Phase',
                  desc: 'Estrogen begins to rise ahead of ovulation; energy often feels steadier.',
                  active: hasData && c.current_phase === 'Follicular Phase',
                  color: 'border-l-teal-600 bg-teal-50/40'
                },
                {
                  name: '3. Ovulatory Phase',
                  desc: 'Mid-cycle ovulation window estimated from your average cycle interval.',
                  active: hasData && c.current_phase === 'Ovulatory Phase',
                  color: 'border-l-rose-400 bg-rose-50/40'
                },
                {
                  name: '4. Luteal Phase',
                  desc: 'Post-ovulation progesterone rise. Gentle movement and balanced meals may ease pre-period discomfort.',
                  active: hasData && c.current_phase === 'Luteal Phase',
                  color: 'border-l-purple-500 bg-purple-50/40'
                }
              ].map((phase, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl border border-slate-100 border-l-4 ${phase.color} ${phase.active ? 'ring-2 ring-teal-600/30' : ''}`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">{phase.name}</span>
                    {phase.active && (
                      <span className="text-[11px] font-bold px-2 py-0.5 bg-teal-700 text-white rounded-full">
                        Current Estimate
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{phase.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Period History List */}
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Recorded Period History
                </h2>
                <span className="text-xs font-bold text-slate-400">
                  ({historyList.length})
                </span>
              </div>

              {historyList.length > 0 && !confirmClearAll && (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="femora-btn-danger femora-btn-sm px-3"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear All</span>
                </button>
              )}

              {confirmClearAll && (
                <div className="flex flex-wrap items-center gap-2 bg-rose-50 p-2 rounded-xl border border-rose-200">
                  <span className="text-[11px] font-semibold text-rose-800 px-1">Reset all?</span>
                  <button
                    type="button"
                    onClick={handleClearAllLogs}
                    className="femora-btn-sm rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 inline-flex items-center justify-center px-3"
                  >
                    Yes, Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="femora-btn-secondary femora-btn-sm rounded-lg px-3"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2 max-h-[min(380px,60dvh)] overflow-y-auto pr-1">
              {historyList.length > 0 ? (
                historyList.map((h, idx) => (
                  <div key={h.id || idx} className="p-3 bg-slate-50 rounded-2xl flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                        <Droplet className="w-4 h-4 fill-current" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-800">{h.start_date}</span>
                          {h.start_date > todayIso && (
                            <span className="text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
                              Scheduled
                            </span>
                          )}
                        </div>
                        <span className="text-slate-500 text-[11px] block">
                          {h.duration || h.period_duration || 5}d bleeding ({h.flow || h.flow_intensity || 'Medium'})
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 bg-white font-bold rounded-lg border border-slate-200 text-slate-700">
                        {h.length || h.cycle_length || 21}d gap
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStartEditLog(h)}
                        aria-label={`Edit cycle starting ${h.start_date}`}
                        className="femora-btn-icon hover:bg-teal-50"
                      >
                        <Edit3 className="w-4 h-4" aria-hidden="true" />
                      </button>

                      {confirmDeleteId === h.id ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteCycle(h.id)}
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
                          onClick={() => setConfirmDeleteId(h.id)}
                          aria-label={`Delete cycle starting ${h.start_date}`}
                          className="femora-btn-icon hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                  <p className="text-xs text-slate-500">No period dates recorded yet.</p>
                  <button
                    type="button"
                    onClick={() => handleStartNewLog()}
                    className="min-h-[44px] px-4 text-xs font-bold text-teal-700 hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Log Period Start Date</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
