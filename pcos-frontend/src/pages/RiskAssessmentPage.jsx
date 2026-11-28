import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  FileText,
  Download,
  Sparkles,
  Activity,
  AlertCircle,
  RefreshCw,
  Clock,
  Loader2
} from 'lucide-react';
import { api } from '../services/api';
import PageContainer from '../components/PageContainer';
import StickyActionBar from '../components/StickyActionBar';
import { useMediaQuery } from '../hooks/useMediaQuery';

const CRITERIA = [
  {
    key: 'irregular_cycles',
    group: 'Rotterdam Criterion 1 of 3',
    title: 'My periods are irregular or frequently delayed (>35 days)',
    desc: 'Includes cycles consistently longer than 35 days, shorter than 21 days, or missed cycles across months.'
  },
  {
    key: 'hirsutism_or_acne',
    group: 'Rotterdam Criterion 2 of 3',
    title: 'Excess facial/body hair growth or persistent adult jawline acne',
    desc: 'Dark/coarse hair growth on chin, upper lip, chest, or abdomen, or persistent hormonal acne.'
  },
  {
    key: 'polycystic_ultrasound',
    group: 'Rotterdam Criterion 3 of 3',
    title: 'Polycystic ovarian appearance noted on an ultrasound scan',
    desc: 'Only select if a clinician or ultrasound report noted polycystic ovarian morphology.'
  },
  {
    key: 'insulin_resistance_symptoms',
    group: 'Metabolic Factor',
    title: 'Fatigue after carbohydrate-rich meals or darkened skin patches',
    desc: 'Includes acanthosis nigricans (darkened neck/underarm skin) or pronounced sugar crashes.'
  },
  {
    key: 'family_history_pcos',
    group: 'Family History',
    title: 'Close relative with PCOS or Type 2 Diabetes',
    desc: 'Mother, sister, or aunt diagnosed with PCOS or insulin resistance conditions.'
  }
];

export default function RiskAssessmentPage({ setCurrentRoute, onShowToast }) {
  const [assessment, setAssessment] = useState({
    irregular_cycles: false,
    hirsutism_or_acne: false,
    polycystic_ultrasound: false,
    insulin_resistance_symptoms: false,
    family_history_pcos: false
  });

  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const resultHeadingRef = useRef(null);
  const isXlUp = useMediaQuery('(min-width: 1280px)');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const [latest, hist] = await Promise.all([
        api.getRiskAssessment(),
        api.getRiskHistory().catch(() => [])
      ]);
      if (latest && latest.has_assessed) {
        setResult(latest);
        if (latest.criteria_inputs) {
          setAssessment((prev) => ({ ...prev, ...latest.criteria_inputs }));
        }
      }
      setHistory(Array.isArray(hist) ? hist : []);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Unable to load risk assessment data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggle = (key) => {
    setAssessment((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const runRiskCalculation = async () => {
    setIsEvaluating(true);
    try {
      const res = await api.calculateRisk(assessment);
      setResult(res);
      if (!isXlUp) {
        requestAnimationFrame(() => {
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          resultHeadingRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
          resultHeadingRef.current?.focus({ preventScroll: true });
        });
      }
      const updatedHistory = await api.getRiskHistory().catch(() => []);
      setHistory(Array.isArray(updatedHistory) ? updatedHistory : []);
      if (onShowToast) {
        onShowToast('Informational screening assessment saved.');
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) {
        onShowToast(err.message || 'Could not calculate risk assessment. Please try again.', 'error');
      }
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleExportRiskPdf = async () => {
    setIsExportingPdf(true);
    try {
      const [fullReport, { generateFemoraPdfReport }] = await Promise.all([
        api.getDoctorReport(),
        import('../utils/pdfReportGenerator'),
      ]);
      const payload = {
        ...fullReport,
        risk_assessment: result || fullReport.risk_assessment,
        risk_history: history.length > 0 ? history : fullReport.risk_history,
      };
      const { filename } = await generateFemoraPdfReport(payload);
      if (onShowToast) {
        onShowToast(`Saved personalized risk PDF as ${filename}.`);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) {
        onShowToast(err.message || 'Could not export risk report PDF.', 'error');
      }
    } finally {
      setIsExportingPdf(false);
    }
  };

  const checkedCount = Object.values(assessment).filter(Boolean).length;
  const mainCriteriaCount = [
    assessment.irregular_cycles,
    assessment.hirsutism_or_acne,
    assessment.polycystic_ultrasound
  ].filter(Boolean).length;

  if (loading && !result && history.length === 0) {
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
    <PageContainer className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-800 px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
          Informational PCOS Screening
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          PCOS Risk &amp; Rotterdam Checklist
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Select the markers that reflect your experience. This score is strictly for educational tracking and consultation preparation — it is not a medical diagnosis. Always consult a qualified physician for clinical evaluation.
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="femora-btn-secondary femora-btn-sm rounded-lg border-rose-200 text-rose-800 px-3 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
        {/* Left: Accessible Checklist */}
        <div className="xl:col-span-7 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6 min-w-0">
          <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-slate-100">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900">Self-Reported Indicators</h2>
              <p className="text-xs text-slate-500 mt-0.5">Select all items that apply and calculate an informational score.</p>
            </div>
            <button
              type="button"
              onClick={runRiskCalculation}
              disabled={isEvaluating}
              aria-busy={isEvaluating}
              className="hidden sm:inline-flex femora-btn-primary femora-btn-sm px-4 shadow-xs"
            >
              {isEvaluating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>Calculate Summary</span>
            </button>
          </div>

          <div className="space-y-3">
            {CRITERIA.map((item) => {
              const isChecked = Boolean(assessment[item.key]);
              const inputId = `risk-${item.key}`;
              return (
                <label
                  key={item.key}
                  htmlFor={inputId}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 min-h-[44px] ${
                    isChecked
                      ? 'bg-teal-50/60 border-teal-600 shadow-xs'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleToggle(item.key)}
                    className="w-5 h-5 mt-0.5 accent-teal-700 text-teal-700 rounded border-slate-300 focus:ring-teal-700 shrink-0 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-teal-100/60 px-2 py-0.5 rounded-full">
                      {item.group}
                    </span>
                    <div className="text-sm font-bold text-slate-900 mt-1">{item.title}</div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="pt-2 space-y-3">
            <div className="flex justify-between text-xs text-slate-500">
              <span>{checkedCount} of 5 indicators selected</span>
              <span className="font-semibold text-teal-700">{mainCriteriaCount} of 3 Rotterdam items selected</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className="bg-teal-700 h-full rounded-full transition-all duration-500"
                style={{ width: `${(checkedCount / 5) * 100}%` }}
              />
            </div>
            <StickyActionBar variant="card">
              <button
                type="button"
                onClick={runRiskCalculation}
                disabled={isEvaluating}
                aria-busy={isEvaluating}
                className="femora-btn-primary femora-btn-block min-h-[48px] rounded-2xl font-extrabold"
              >
                {isEvaluating ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>Generate Informational Risk Summary</span>
              </button>
            </StickyActionBar>
          </div>
        </div>

        {/* Right: Results + Historical Assessments */}
        <div className="xl:col-span-5 space-y-6 min-w-0">
          {result ? (
            <div className="p-6 sm:p-8 bg-gradient-to-br from-teal-800 to-teal-900 text-white rounded-3xl shadow-xl space-y-5 animate-fadeIn scroll-mt-4">
              <div className="flex justify-between items-start gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Informational Result</span>
                  <h2 ref={resultHeadingRef} tabIndex={-1} className="text-2xl font-extrabold mt-1 rounded-md focus-visible:outline-2 focus-visible:outline-emerald-300">
                    {result.risk_level || 'Assessed'}
                  </h2>
                  {result.assessment_date && (
                    <p className="text-[11px] text-teal-200 mt-0.5">Recorded {result.assessment_date}</p>
                  )}
                </div>
                <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-emerald-300 font-extrabold text-lg shrink-0">
                  {result.risk_score ?? 0}%
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15 space-y-2">
                <div className="text-xs font-bold text-teal-200 uppercase tracking-wider">Rotterdam Marker Count</div>
                <div className="text-sm font-bold text-white">
                  {result.criteria_count ?? 0} of 3 primary markers selected
                  {result.rotterdam_met
                    ? <span className="text-emerald-300"> — advisable to review with a clinician</span>
                    : <span className="text-teal-200"> — below 2-marker threshold</span>}
                </div>
                <div className="text-xs text-teal-100 font-medium">{result.phenotype}</div>
              </div>

              {result.sub_risks && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-200">Factor Summary</div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-teal-100">
                      <span>Insulin sensitivity factor</span>
                      <span className="font-bold text-white">{result.sub_risks.insulin_resistance || 'Lower'}</span>
                    </div>
                    <div className="w-full bg-teal-950/60 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-400 h-full rounded-full transition-all duration-500"
                        style={{
                          width: String(result.sub_risks.insulin_resistance).includes('Elevated') ? '80%' : '25%'
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-teal-100">
                      <span>BMI metabolic factor</span>
                      <span className="font-bold text-white">{result.sub_risks.metabolic_syndrome || 'Lower'}</span>
                    </div>
                    <div className="w-full bg-teal-950/60 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                        style={{
                          width: String(result.sub_risks.metabolic_syndrome).includes('Elevated')
                            ? '80%'
                            : String(result.sub_risks.metabolic_syndrome).includes('Moderate')
                            ? '50%'
                            : '20%'
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="p-3 rounded-xl bg-teal-950/50 border border-teal-700/60 text-[11px] text-teal-100 leading-relaxed">
                Non-diagnostic notice: This screening summary reflects your self-reported entries and does not constitute a medical diagnosis.
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleExportRiskPdf}
                  disabled={isExportingPdf}
                  aria-busy={isExportingPdf}
                  className="femora-btn femora-btn-block femora-btn-sm rounded-xl bg-white text-teal-900 hover:bg-teal-50 shadow-md py-3"
                >
                  {isExportingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>Export Analytical Risk Report (PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentRoute('reports')}
                  className="femora-btn femora-btn-block femora-btn-sm rounded-xl bg-white/10 text-white border border-white/25 hover:bg-white/20 py-3"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>Open Doctor Consultation Summary</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-8 bg-gradient-to-br from-slate-900 to-teal-950 text-white rounded-3xl shadow-xl space-y-5 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-800/40 border border-teal-500/30 flex items-center justify-center text-teal-300">
                <ShieldAlert className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-white">No Assessment Saved Yet</h2>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Review the 5 questions on the left and tap <strong>Generate Informational Risk Summary</strong> to save your first screening record.
                </p>
              </div>
            </div>
          )}

          {result?.recommendations && result.recommendations.length > 0 && (
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Suggested Next Steps</h3>
              <div className="space-y-2">
                {result.recommendations.map((rec, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Historical Assessment Records */}
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Past Assessments ({history.length})
              </h3>
            </div>
            {history.length > 0 ? (
              <div className="space-y-2 max-h-[min(14rem,50dvh)] overflow-y-auto pr-1 text-xs">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setResult(item);
                      if (item.criteria_inputs) {
                        setAssessment((prev) => ({ ...prev, ...item.criteria_inputs }));
                      }
                    }}
                    className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-teal-50/50 border border-slate-100 flex justify-between items-center gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800">{item.assessment_date}</div>
                      <div className="text-[11px] text-slate-500 truncate">{item.phenotype}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-teal-800 shrink-0">
                      {item.risk_score}% ({item.risk_category})
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Previous saved assessments will appear here.</p>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
