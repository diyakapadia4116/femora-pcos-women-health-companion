import React, { useState, useEffect, useCallback } from 'react';
import {
  Printer,
  Download,
  CheckCircle2,
  Activity,
  AlertCircle,
  Moon,
  Droplet,
  Zap,
  RefreshCw,
  Save,
  Trash2,
  FileText,
  Loader2
} from 'lucide-react';
import { api } from '../services/api';
import Logo from '../components/Logo';
import PageContainer from '../components/PageContainer';

export default function ReportsPage({ user, onShowToast }) {
  const [report, setReport] = useState(null);
  const [savedReports, setSavedReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const [data, savedList] = await Promise.all([
        api.getDoctorReport(),
        api.getSavedReports().catch(() => [])
      ]);
      setReport(data);
      setSavedReports(Array.isArray(savedList) ? savedList : []);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Could not load consultation report.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport, user]);

  const handleExportPdf = async () => {
    if (!report) return;
    setIsExportingPdf(true);
    try {
      const { generateFemoraPdfReport } = await import('../utils/pdfReportGenerator');
      const { filename } = await generateFemoraPdfReport(report);
      if (onShowToast) {
        onShowToast(`Saved analytical PDF report as ${filename}.`);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) {
        onShowToast(err.message || 'Could not generate PDF report. Please try again.', 'error');
      }
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSaveSnapshot = async () => {
    setIsSavingSnapshot(true);
    try {
      await api.generateReport('Health Consultation Summary', 'Consultation Summary');
      if (onShowToast) onShowToast('Report snapshot saved to your history.');
      const savedList = await api.getSavedReports().catch(() => []);
      setSavedReports(Array.isArray(savedList) ? savedList : []);
    } catch (err) {
      if (onShowToast) onShowToast(err.message || 'Could not save report snapshot.', 'error');
    } finally {
      setIsSavingSnapshot(false);
    }
  };

  const handleDownloadSummary = () => {
    if (!report) return;
    const todayIso = new Date().toISOString().split('T')[0];
    const lines = [
      'FEMORA — HEALTH CONSULTATION SUMMARY',
      `Generated: ${todayIso}`,
      '------------------------------------------------------------',
      `Patient Name: ${user?.full_name || report.patient_name || 'User'}`,
      `Age: ${user?.age || report.patient_age || 'Not set'}`,
      `Height: ${user?.height_cm ? `${user.height_cm} cm` : 'Not set'}`,
      `Weight: ${user?.weight_kg ? `${user.weight_kg} kg` : 'Not set'}`,
      `BMI: ${report.patient_bmi ? `${report.patient_bmi} kg/m^2` : 'Not set'}`,
      '',
      'CYCLE SUMMARY',
      report.cycle_summary
        ? `Avg Cycle Length: ${report.cycle_summary.average_length} days | Regularity: ${report.cycle_summary.regularity} | Cycles Logged: ${report.cycle_summary.total_cycles}`
        : 'No cycle logs recorded yet.',
      '',
      'TOP SYMPTOMS',
      ...(report.top_symptoms?.length > 0
        ? report.top_symptoms.map((s) => `- ${s.name}: ${s.severity} (${s.frequency})`)
        : ['No symptom logs recorded yet.']),
      '',
      'LIFESTYLE SUMMARY',
      report.lifestyle_summary
        ? `Sleep: ${report.lifestyle_summary.avg_sleep} hrs | Stress: ${report.lifestyle_summary.avg_stress}/10 | Water: ${report.lifestyle_summary.avg_water}L | Activity: ${report.lifestyle_summary.avg_activity} mins avg`
        : 'No lifestyle logs recorded yet.',
      '',
      'INFORMATIONAL ROTTERDAM SCREENING',
      report.rotterdam_evaluation
        ? `Pattern: ${report.rotterdam_evaluation.phenotype} | Criteria: ${report.rotterdam_evaluation.criteria_met} | Score: ${report.rotterdam_evaluation.risk_score}% (${report.rotterdam_evaluation.risk_category})`
        : 'No risk assessment completed yet.',
      '',
      'Disclaimer: Self-tracked summary for physician discussion only; not a medical diagnosis.'
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `femora_consultation_summary_${todayIso}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    if (onShowToast) onShowToast('Consultation summary downloaded.');
  };

  const handleDeleteSnapshot = async (id) => {
    try {
      await api.deleteReport(id);
      setSavedReports((prev) => prev.filter((r) => r.id !== id));
      if (onShowToast) onShowToast('Saved report removed.');
    } catch (err) {
      if (onShowToast) onShowToast(err.message || 'Could not remove saved report.', 'error');
    }
  };

  if (loading && !report) {
    return (
      <PageContainer width="4xl" className="animate-pulse">
        <div aria-busy="true" className="space-y-6">
          <div className="h-28 bg-white rounded-3xl border border-slate-200/80" />
          <div className="h-96 bg-white rounded-3xl border border-slate-200/80" />
        </div>
      </PageContainer>
    );
  }

  if (errorMsg && !report) {
    return (
      <PageContainer width="4xl">
        <div className="bg-white p-8 rounded-3xl border border-rose-200 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">Could not load consultation report</h2>
          <p className="text-sm text-slate-600">{errorMsg}</p>
          <button type="button" onClick={loadReport} className="femora-btn-primary">
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </PageContainer>
    );
  }

  const hasData = report?.has_data;
  const today = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <PageContainer width="4xl" className="space-y-6 animate-fadeIn">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs print:hidden no-print">
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700 px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
            Consultation Export
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
            Doctor Consultation Summary
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Export a structured analytical PDF report saved automatically as <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">name_date_time.pdf</code>, or save a dated snapshot.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            aria-busy={isExportingPdf}
            className="col-span-2 femora-btn-primary femora-btn-sm rounded-xl px-4"
          >
            {isExportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>Export PDF Report</span>
          </button>
          <button
            type="button"
            onClick={handleSaveSnapshot}
            disabled={isSavingSnapshot}
            aria-busy={isSavingSnapshot}
            className="col-span-2 sm:col-span-1 femora-btn-soft femora-btn-sm rounded-xl px-4"
          >
            {isSavingSnapshot ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>Save Snapshot</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="femora-btn-secondary femora-btn-sm rounded-xl px-3.5"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSummary}
            className="femora-btn-secondary femora-btn-sm rounded-xl px-3.5 text-slate-600"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>.TXT</span>
          </button>
        </div>
      </div>

      {/* Printable Report Document */}
      <div className="bg-white p-5 sm:p-10 rounded-3xl border border-slate-200/80 shadow-lg space-y-8 print:border-none print:shadow-none print:p-0">
        {/* Report Header */}
        <div className="flex flex-wrap justify-between items-start gap-4 pb-5 border-b-2 border-teal-600">
          <div className="flex items-center gap-3">
            <Logo size="lg" className="shadow-sm border border-slate-200" />
            <div>
              <div className="text-teal-800 font-extrabold text-lg tracking-tight">femora.</div>
              <p className="text-[11px] font-semibold text-slate-500 lowercase tracking-wide">your cycle, your rhythm</p>
            </div>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-500 space-y-0.5">
            <p className="font-bold text-slate-800">{today}</p>
            <p>{hasData ? 'Active Tracking Summary' : 'Baseline Profile Summary'}</p>
          </div>
        </div>

        {/* Report Visual Banner */}
        <div className="w-full h-36 sm:h-48 rounded-2xl overflow-hidden shadow-sm border border-slate-100 print-avoid-break">
          <img
            src="/report_pic.jpg"
            alt="Femora Consultation Summary Banner"
            width={781}
            height={342}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Section 1: About Patient */}
        <div className="space-y-3 print-avoid-break">
          <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-[11px] font-bold flex items-center justify-center">1</span>
            <span>Patient Profile</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: 'Name', value: user?.full_name || report?.patient_name || 'User' },
              { label: 'Age', value: user?.age ? `${user.age} yrs` : report?.patient_age ? `${report.patient_age} yrs` : 'Not set' },
              { label: 'Weight', value: user?.weight_kg ? `${user.weight_kg} kg` : 'Not set' },
              { label: 'Height', value: user?.height_cm ? `${user.height_cm} cm` : 'Not set' },
            ].map((item, i) => (
              <div key={i} className="p-3.5 sm:p-4 bg-slate-50 rounded-2xl border border-slate-100 min-w-0">
                <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider block">{item.label}</span>
                <strong className="text-slate-900 text-xs sm:text-sm font-bold block break-words">{item.value}</strong>
              </div>
            ))}
          </div>
          {report?.patient_bmi && (
            <div className="p-4 bg-teal-50/60 rounded-2xl border border-teal-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-teal-900">Body Mass Index (BMI)</span>
                <p className="text-[11px] text-slate-500 mt-0.5">Calculated from height and weight in profile</p>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-teal-900">
                {report.patient_bmi}
                <span className="text-xs font-medium text-slate-500 ml-1">kg/m²</span>
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Cycle Summary */}
        <div className="space-y-3 print-avoid-break">
          <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center">2</span>
            <span>Cycle History Summary</span>
          </h2>
          <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/50 border border-rose-100 text-sm text-slate-700">
            {report?.cycle_summary ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-white rounded-xl border border-rose-100">
                  <span className="text-slate-400 block font-medium">Average Cycle Length</span>
                  <strong className="text-slate-900">{report.cycle_summary.average_length} days</strong>
                </div>
                <div className="p-3 bg-white rounded-xl border border-rose-100">
                  <span className="text-slate-400 block font-medium">Variability / Regularity</span>
                  <strong className="text-slate-900">{report.cycle_summary.regularity}</strong>
                </div>
                <div className="p-3 bg-white rounded-xl border border-rose-100">
                  <span className="text-slate-400 block font-medium">Total Cycles Logged</span>
                  <strong className="text-slate-900">{report.cycle_summary.total_cycles}</strong>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-3">
                No cycle logs recorded yet.
              </p>
            )}
          </div>
        </div>

        {/* Section 3: Symptoms */}
        <div className="space-y-3 print-avoid-break">
          <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center">3</span>
            <span>Reported Symptom Averages</span>
          </h2>
          {report?.top_symptoms && report.top_symptoms.length > 0 ? (
            <div className="space-y-2">
              {report.top_symptoms.map((s, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-slate-800">{s.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-slate-600">
                    <span>Avg Rating: <strong className="text-slate-900">{s.severity}</strong></span>
                    <span>Prevalence: <strong className="text-slate-900">{s.frequency}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
              No symptom entries recorded yet.
            </div>
          )}
        </div>

        {/* Section 4: Lifestyle Summary */}
        <div className="space-y-3 print-avoid-break">
          <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-[11px] font-bold flex items-center justify-center">4</span>
            <span>Lifestyle Averages</span>
          </h2>
          {report?.lifestyle_summary ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { icon: Moon, label: 'Avg Sleep', value: `${report.lifestyle_summary.avg_sleep} hrs`, cardClass: 'bg-indigo-50/60 border-indigo-100', iconClass: 'text-indigo-600' },
                { icon: Zap, label: 'Avg Stress', value: `${report.lifestyle_summary.avg_stress}/10`, cardClass: 'bg-amber-50/60 border-amber-100', iconClass: 'text-amber-600' },
                { icon: Droplet, label: 'Avg Water', value: `${report.lifestyle_summary.avg_water}L/day`, cardClass: 'bg-sky-50/60 border-sky-100', iconClass: 'text-sky-600' },
                { icon: Activity, label: 'Avg Activity', value: `${report.lifestyle_summary.avg_activity} mins`, cardClass: 'bg-emerald-50/60 border-emerald-100', iconClass: 'text-emerald-600' },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className={`p-4 rounded-2xl border space-y-1 ${item.cardClass}`}>
                    <Icon className={`w-4 h-4 ${item.iconClass}`} aria-hidden="true" />
                    <span className="text-[11px] text-slate-500 font-medium block">{item.label}</span>
                    <strong className="text-sm text-slate-900">{item.value}</strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
              No lifestyle logs recorded yet.
            </div>
          )}
        </div>

        {/* Section 5: Screening Result */}
        <div className="space-y-3 print-avoid-break">
          <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-[11px] font-bold flex items-center justify-center">5</span>
            <span>Informational Risk &amp; Rotterdam Breakdown</span>
          </h2>
          <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/50 border border-purple-100 text-xs text-slate-700 space-y-3">
            {report?.rotterdam_evaluation ? (
              <>
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <span className="font-semibold text-slate-600">Self-check summary ({report.rotterdam_evaluation.assessment_date}):</span>
                  <span className="font-bold text-purple-900">{report.rotterdam_evaluation.risk_score}% ({report.rotterdam_evaluation.risk_category})</span>
                </div>
                <p className="font-semibold text-slate-800">{report.rotterdam_evaluation.phenotype}</p>
                <p className="text-slate-600">{report.rotterdam_evaluation.criteria_met}</p>

                {report?.risk_assessment?.factor_breakdown && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {['irregular_cycles', 'hirsutism', 'adult_acne', 'polycystic_ultrasound', 'insulin_resistance', 'bmi_factor', 'family_history']
                      .filter((k) => report.risk_assessment.factor_breakdown[k]?.present)
                      .map((k) => {
                        const f = report.risk_assessment.factor_breakdown[k];
                        return (
                          <div key={k} className="p-2.5 rounded-xl bg-white border border-purple-100 flex justify-between items-start gap-2">
                            <span className="text-slate-700 font-medium">{f.detail}</span>
                            <span className="text-[11px] font-bold text-rose-700 shrink-0">+{f.weight} pts</span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </>
            ) : (
              <p className="text-slate-500 text-center py-2">
                No risk self-check saved yet.
              </p>
            )}
          </div>
        </div>

        {/* Section 6: Lab Questions Checklist */}
        <div className="space-y-3 print-avoid-break">
          <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center">6</span>
            <span>Tests to Discuss with a Clinician</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { test: 'Fasting Glucose / Insulin / HbA1c', why: 'Evaluates insulin sensitivity and glucose tolerance' },
              { test: 'Androgen & Gonadotropin Panel', why: 'Total/free testosterone, LH, FSH for hormone context' },
              { test: 'Thyroid Panel (TSH)', why: 'Helps rule out thyroid dysfunction overlapping with cycle changes' },
              { test: 'Serum 25-OH Vitamin D', why: 'Checks baseline Vitamin D status' },
              { test: 'Lipid Panel', why: 'Assesses cholesterol and triglyceride baselines' },
              { test: 'Pelvic Ultrasound', why: 'Clinician-ordered imaging to evaluate ovarian morphology' },
            ].map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-slate-800">{item.test}</strong>
                  <p className="text-slate-500 mt-0.5">{item.why}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="pt-5 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed text-center">
          Prepared from self-reported entries in Femora for physician consultation support. This summary is informational only and does not constitute medical advice or a clinical diagnosis.
        </div>
      </div>

      {/* Saved Consultation Snapshots */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 no-print print:hidden">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-teal-700" aria-hidden="true" />
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Saved Consultation Snapshots ({savedReports.length})
          </h2>
        </div>
        {savedReports.length > 0 ? (
          <div className="space-y-2">
            {savedReports.map((r) => (
              <div key={r.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex justify-between items-center gap-3 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-slate-800 break-words">{r.title}</div>
                  <div className="text-[11px] text-slate-500 break-words">
                    {r.report_type} | Avg Cycle: {r.summary_data?.avg_cycle_length ?? 'N/A'}d | Risk Score: {r.summary_data?.risk_score ?? 'Pending'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSnapshot(r.id)}
                  aria-label={`Delete snapshot ${r.title}`}
                  className="femora-btn-icon hover:text-rose-600 hover:bg-rose-50 shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Tap Save Snapshot above to keep a timestamped copy of your summary in your account.</p>
        )}
      </div>
    </PageContainer>
  );
}
