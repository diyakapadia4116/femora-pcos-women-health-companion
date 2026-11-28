import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  Download,
  Save,
  LogOut,
  Scale,
  AlertCircle,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { api } from '../services/api';
import PageContainer from '../components/PageContainer';
import StickyActionBar from '../components/StickyActionBar';

export default function ProfilePage({ user, onUpdateUser, onLogout, onShowToast }) {
  const hasEditedRef = useRef(false);
  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone_number: user?.phone_number || '',
    bio: user?.bio || '',
    age: user?.age || 25,
    height_cm: user?.height_cm || 165,
    weight_kg: user?.weight_kg || 60,
    pcos_diagnosed: Boolean(user?.pcos_diagnosed),
    diagnosis_year: user?.diagnosis_year ?? '',
    medical_history: user?.medical_history || '',
    target_sleep_hours: user?.target_sleep_hours || 8.0,
    target_water_liters: user?.target_water_liters || 2.5,
  });

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const fresh = await api.getProfile();
      if (!hasEditedRef.current) {
        setProfile({
          full_name: fresh.full_name || '',
          email: fresh.email || '',
          phone_number: fresh.phone_number || '',
          bio: fresh.bio || '',
          age: fresh.age ?? 25,
          height_cm: fresh.height_cm ?? 165,
          weight_kg: fresh.weight_kg ?? 60,
          pcos_diagnosed: Boolean(fresh.pcos_diagnosed),
          diagnosis_year: fresh.diagnosis_year ?? '',
          medical_history: fresh.medical_history || '',
          target_sleep_hours: fresh.target_sleep_hours ?? 8.0,
          target_water_liters: fresh.target_water_liters ?? 2.5,
        });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load latest profile settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  const updateField = (updater) => {
    hasEditedRef.current = true;
    setProfile((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  };

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const heightM = Number(profile.height_cm) / 100;
  const bmi =
    heightM > 0 && Number(profile.weight_kg) > 0
      ? (Number(profile.weight_kg) / (heightM * heightM)).toFixed(1)
      : '—';

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!profile.full_name.trim()) {
      setErrorMsg('Full name cannot be empty.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        full_name: profile.full_name.trim(),
        phone_number: profile.phone_number.trim(),
        bio: profile.bio.trim(),
        age: Number(profile.age),
        height_cm: Number(profile.height_cm),
        weight_kg: Number(profile.weight_kg),
        pcos_diagnosed: Boolean(profile.pcos_diagnosed),
        diagnosis_year:
          profile.pcos_diagnosed && profile.diagnosis_year
            ? Number(profile.diagnosis_year)
            : null,
        medical_history: profile.medical_history.trim(),
        target_sleep_hours: Number(profile.target_sleep_hours),
        target_water_liters: Number(profile.target_water_liters),
      };
      const updated = await api.updateProfile(payload);
      hasEditedRef.current = false;
      if (onUpdateUser) onUpdateUser(updated);
      onShowToast('Profile settings updated successfully.');
    } catch (err) {
      console.error(err);
      const msg = err.message || 'Could not save profile changes. Please verify inputs.';
      setErrorMsg(msg);
      onShowToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const [cycles, symptoms, lifestyle, risks] = await Promise.all([
        api.getCycleLogs().catch(() => null),
        api.getSymptomLogs().catch(() => []),
        api.getLifestyleLogs().catch(() => []),
        api.getRiskHistory().catch(() => []),
      ]);
      const exportBundle = {
        exported_at: new Date().toISOString(),
        profile,
        cycle_logs: cycles?.history || [],
        symptom_logs: symptoms,
        lifestyle_logs: lifestyle,
        risk_assessments: risks
      };
      const blob = new Blob([JSON.stringify(exportBundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `femora_health_export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      onShowToast('Health records exported as JSON.');
    } catch (err) {
      onShowToast(err.message || 'Export failed.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  if (loading && !profile.email) {
    return (
      <PageContainer width="4xl" className="animate-pulse">
        <div aria-busy="true" className="space-y-6">
          <div className="h-28 bg-white rounded-3xl border border-slate-200/80" />
          <div className="h-96 bg-white rounded-3xl border border-slate-200/80" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer width="4xl" className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-4 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700 px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
            Account &amp; Biometrics
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Profile Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Update your personal health baselines, daily targets, and account preferences.
          </p>
        </div>

        {onLogout && (
          !confirmLogout ? (
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              className="femora-btn-danger femora-btn-sm rounded-xl border border-rose-200 px-4"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 bg-rose-50 p-2 rounded-xl border border-rose-200">
              <span className="text-xs font-bold text-rose-800 px-1">Sign out now?</span>
              <button
                type="button"
                onClick={onLogout}
                className="femora-btn-danger femora-btn-sm rounded-lg bg-rose-600 text-white hover:bg-rose-700 px-3"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="femora-btn-secondary femora-btn-sm rounded-lg px-3"
              >
                Cancel
              </button>
            </div>
          )
        )}
      </div>

      {errorMsg && (
        <div id="profile-error" role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-800">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadProfile}
            className="femora-btn-secondary femora-btn-sm rounded-lg border-rose-200 text-rose-800 px-3 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reload</span>
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identity & Biometrics */}
        <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-5 pb-6 border-b border-slate-100">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-teal-800 to-teal-600 text-white font-extrabold text-2xl flex items-center justify-center ring-4 ring-teal-700/20 shadow-md tracking-wider shrink-0">
              {profile.full_name
                ? profile.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
                : 'U'}
            </div>
            <div className="text-center sm:text-left space-y-1 min-w-0">
              <h2 className="text-xl font-bold text-slate-900 truncate">{profile.full_name || 'User'}</h2>
              <p className="text-xs text-slate-500 truncate" title={profile.email}>{profile.email}</p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold border border-teal-100">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{profile.pcos_diagnosed ? 'Confirmed PCOS Diagnosis' : 'Tracking & Monitoring'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div>
              <label htmlFor="prof-name" className="femora-label">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                aria-invalid={Boolean(errorMsg && !profile.full_name.trim())}
                aria-describedby={errorMsg ? 'profile-error' : undefined}
                value={profile.full_name}
                onChange={(e) => updateField({ full_name: e.target.value })}
                className="femora-input"
              />
            </div>

            <div>
              <label htmlFor="prof-email" className="femora-label">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                autoComplete="email"
                disabled
                value={profile.email}
                className="femora-input bg-slate-100 text-slate-500 font-medium"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="femora-label">
                Phone Number (Optional)
              </label>
              <input
                id="prof-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                value={profile.phone_number}
                onChange={(e) => updateField({ phone_number: e.target.value })}
                placeholder="Optional contact number"
                className="femora-input"
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="femora-label">
                Short Note / Goal
              </label>
              <input
                id="prof-bio"
                type="text"
                enterKeyHint="next"
                value={profile.bio}
                onChange={(e) => updateField({ bio: e.target.value })}
                placeholder="e.g., Tracking irregular cycles and sleep"
                className="femora-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div>
              <label htmlFor="prof-age" className="femora-label">
                Age
              </label>
              <input
                id="prof-age"
                type="number"
                inputMode="numeric"
                enterKeyHint="next"
                min="10"
                max="120"
                value={profile.age}
                onChange={(e) => updateField({ age: Number(e.target.value) })}
                className="femora-input tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="prof-height" className="femora-label">
                Height (cm)
              </label>
              <input
                id="prof-height"
                type="number"
                inputMode="decimal"
                enterKeyHint="next"
                min="50"
                max="260"
                step="0.5"
                value={profile.height_cm}
                onChange={(e) => updateField({ height_cm: Number(e.target.value) })}
                className="femora-input tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="prof-weight" className="femora-label">
                Weight (kg)
              </label>
              <input
                id="prof-weight"
                type="number"
                inputMode="decimal"
                enterKeyHint="next"
                min="20"
                max="350"
                step="0.5"
                value={profile.weight_kg}
                onChange={(e) => updateField({ weight_kg: Number(e.target.value) })}
                className="femora-input tabular-nums"
              />
            </div>
          </div>

          <div className="p-4 bg-teal-50/60 rounded-2xl border border-teal-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
                <Scale className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-teal-900 uppercase">Calculated BMI</h3>
                <p className="text-xs text-slate-600">Updated from your height and weight inputs</p>
              </div>
            </div>
            <div className="text-xl font-extrabold text-teal-900 tabular-nums">
              {bmi} <span className="text-xs font-semibold text-slate-500">kg/m²</span>
            </div>
          </div>

          {/* Clinical History & Targets */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Health Context &amp; Targets</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <label htmlFor="prof-diagnosed" className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3 cursor-pointer">
                <input
                  id="prof-diagnosed"
                  type="checkbox"
                  checked={profile.pcos_diagnosed}
                  onChange={(e) =>
                    updateField((prev) => ({
                      ...prev,
                      pcos_diagnosed: e.target.checked,
                      diagnosis_year: e.target.checked ? prev.diagnosis_year : ''
                    }))
                  }
                  className="w-4 h-4 accent-teal-700 text-teal-700 rounded border-slate-300"
                />
                <span className="text-xs font-semibold text-slate-800">Clinically diagnosed with PCOS</span>
              </label>

              {profile.pcos_diagnosed && (
                <div>
                  <label htmlFor="prof-diag-year" className="femora-label mb-1">
                    Year of Diagnosis
                  </label>
                  <input
                    id="prof-diag-year"
                    type="number"
                    inputMode="numeric"
                    min="1950"
                    max="2100"
                    value={profile.diagnosis_year}
                    onChange={(e) => updateField({ diagnosis_year: e.target.value })}
                    placeholder="e.g., 2022"
                    className="femora-input tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-target-sleep" className="femora-label">
                  Daily Sleep Target (hours)
                </label>
                <input
                  id="prof-target-sleep"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="4"
                  max="14"
                  value={profile.target_sleep_hours}
                  onChange={(e) => updateField({ target_sleep_hours: Number(e.target.value) })}
                  className="femora-input tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="prof-target-water" className="femora-label">
                  Daily Water Target (liters)
                </label>
                <input
                  id="prof-target-water"
                  type="number"
                  inputMode="decimal"
                  step="0.25"
                  min="0.5"
                  max="10"
                  value={profile.target_water_liters}
                  onChange={(e) => updateField({ target_water_liters: Number(e.target.value) })}
                  className="femora-input tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-history" className="femora-label">
                Medical Notes (Optional)
              </label>
              <textarea
                id="prof-history"
                rows={3}
                value={profile.medical_history}
                onChange={(e) => updateField({ medical_history: e.target.value })}
                placeholder="Optional notes on medications, lab trends, or relevant history..."
                className="femora-textarea"
              />
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <StickyActionBar variant="page">
          <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleExportData}
              disabled={isExporting}
              aria-busy={isExporting}
              className="femora-btn-secondary femora-btn-block sm:w-auto min-h-[48px] rounded-2xl text-xs font-bold px-6"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Export Health Records (JSON)</span>
            </button>

            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="femora-btn-primary femora-btn-block sm:w-auto min-h-[48px] rounded-2xl px-8"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Save Profile Changes</span>
            </button>
          </div>
        </StickyActionBar>
      </form>
    </PageContainer>
  );
}
