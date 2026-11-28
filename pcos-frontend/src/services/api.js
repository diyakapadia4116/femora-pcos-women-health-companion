const DEFAULT_BACKEND = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://127.0.0.1:8000'
  : 'https://femora-pcos-backend.onrender.com';

const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_BACKEND).replace(/\/$/, '') + '/api';
const BACKEND_ROOT = (import.meta.env.VITE_API_URL || DEFAULT_BACKEND).replace(/\/$/, '');

let authExpiredCallback = null;

export const setAuthExpiredHandler = (handler) => {
  authExpiredCallback = handler;
};

// Best-effort wakeup ping for Render cold starts
export const pingBackend = async () => {
  try {
    await fetch(BACKEND_ROOT, { method: 'GET', cache: 'no-store' });
  } catch {
    // Ignore transient wakeup failure
  }
};

const clearStoredSession = () => {
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('pcos_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    localStorage.removeItem('pcos_token');
    localStorage.removeItem('pcos_user');
  }
};

const getHeaders = () => {
  const token = localStorage.getItem('pcos_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

const parseErrorMessage = async (res, fallback) => {
  try {
    const raw = await res.text();
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.detail === 'string') return parsed.detail;
    if (Array.isArray(parsed?.detail) && parsed.detail.length > 0) {
      return parsed.detail.map((e) => e.msg || e.type).join('; ');
    }
    if (typeof parsed?.message === 'string') return parsed.message;
  } catch {
    // Ignore non-JSON error body
  }
  return fallback;
};

const authFetch = async (url, options = {}, fallbackError = 'Request failed. Please try again.') => {
  const token = localStorage.getItem('pcos_token');
  if (!token) {
    if (authExpiredCallback) authExpiredCallback('Please log in to continue.');
    throw new Error('Authentication required. Please log in.');
  }

  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        ...getHeaders(),
        ...(options.headers || {})
      }
    });
  } catch {
    throw new Error('Unable to connect to the server. Please verify your connection and try again.');
  }

  if (res.status === 401) {
    clearStoredSession();
    if (authExpiredCallback) {
      authExpiredCallback('Your session has expired. Please log in again.');
    }
    throw new Error('Your session has expired. Please log in again.');
  }

  if (!res.ok) {
    const msg = await parseErrorMessage(res, fallbackError);
    throw new Error(msg);
  }

  if (res.status === 204) return null;
  return await res.json();
};

export const parseLocalIso = (isoStr) => {
  if (!isoStr || typeof isoStr !== 'string') return null;
  const parts = isoStr.split('T')[0].split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
};

export const toLocalIso = (dateObj) => {
  const d = dateObj || new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const normalizeRiskRecord = (data, fallbackUser = {}) => {
  if (!data) return null;
  const breakdown = data.factor_breakdown || {};
  const flags = breakdown.rotterdam_flags || {
    irregular_cycles: data.avg_cycle_length > 35 || data.avg_cycle_length < 21,
    hirsutism_or_acne: Boolean(data.excessive_hair_growth || data.adult_acne),
    polycystic_ultrasound: false,
    insulin_resistance_symptoms: Boolean(data.insulin_resistance),
    family_history_pcos: Boolean(data.family_history),
  };
  const criteriaCount =
    typeof breakdown.criteria_count === 'number'
      ? breakdown.criteria_count
      : [flags.irregular_cycles, flags.hirsutism_or_acne, flags.polycystic_ultrasound].filter(Boolean).length;

  const rotterdamMet =
    typeof breakdown.rotterdam_met === 'boolean' ? breakdown.rotterdam_met : criteriaCount >= 2;

  let phenotype = breakdown.phenotype;
  if (!phenotype) {
    if (flags.irregular_cycles && flags.hirsutism_or_acne && flags.polycystic_ultrasound) {
      phenotype = 'Pattern A: Irregular Cycles + Androgenic Signs + Ultrasound Findings';
    } else if (flags.irregular_cycles && flags.hirsutism_or_acne) {
      phenotype = 'Pattern B: Irregular Cycles + Androgenic Signs';
    } else if (flags.hirsutism_or_acne && flags.polycystic_ultrasound) {
      phenotype = 'Pattern C: Androgenic Signs + Ultrasound Findings';
    } else if (flags.irregular_cycles && flags.polycystic_ultrasound) {
      phenotype = 'Pattern D: Irregular Cycles + Ultrasound Findings';
    } else if (criteriaCount === 1) {
      phenotype = 'Sub-threshold (1 of 3 primary signs reported)';
    } else {
      phenotype = 'No primary Rotterdam markers reported';
    }
  }

  const bmi =
    data.bmi ||
    (fallbackUser.weight_kg && fallbackUser.height_cm
      ? Number((fallbackUser.weight_kg / ((fallbackUser.height_cm / 100) ** 2)).toFixed(1))
      : 22.0);

  const subRisks = breakdown.sub_risks || {
    insulin_resistance: data.insulin_resistance ? 'Elevated' : 'Lower',
    metabolic_syndrome: bmi >= 30 ? 'Elevated' : bmi >= 25 ? 'Moderate' : 'Lower',
    rotterdam_criteria: `${criteriaCount} of 3 reported`
  };

  return {
    id: data.id,
    has_assessed: true,
    assessment_date: data.assessment_date,
    criteria_inputs: flags,
    rotterdam_met: rotterdamMet,
    criteria_count: criteriaCount,
    phenotype,
    risk_score: data.risk_score,
    risk_level: data.risk_category,
    risk_category: data.risk_category,
    factor_breakdown: breakdown,
    educational_summary: data.educational_summary,
    sub_risks: subRisks,
    recommendations:
      Array.isArray(breakdown.recommendations) && breakdown.recommendations.length > 0
        ? breakdown.recommendations
        : [data.educational_summary]
  };
};

export const api = {
  // ----------------------------------------
  // AUTHENTICATION
  // ----------------------------------------
  async login(email, password) {
    let res;
    try {
      res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: (email || '').trim().toLowerCase(), password })
      });
    } catch {
      throw new Error('Cannot connect to server. Please ensure the backend service is running.');
    }

    if (!res.ok) {
      const msg = await parseErrorMessage(res, 'Login failed. Please check your email and password.');
      throw new Error(msg);
    }

    const data = await res.json();
    localStorage.setItem('pcos_token', data.access_token);
    localStorage.setItem('pcos_user', JSON.stringify(data.user));
    return data;
  },

  async demoLogin() {
    let res;
    try {
      res = await fetch(`${API_BASE}/auth/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
    } catch {
      throw new Error('Cannot connect to server. Please ensure the backend service is running.');
    }

    if (!res.ok) {
      const msg = await parseErrorMessage(res, 'Demo login could not be completed.');
      throw new Error(msg);
    }

    const data = await res.json();
    localStorage.setItem('pcos_token', data.access_token);
    localStorage.setItem('pcos_user', JSON.stringify(data.user));
    return data;
  },

  async register(paramsOrName, email, password) {
    const payload =
      typeof paramsOrName === 'object' && paramsOrName !== null
        ? {
            full_name: (paramsOrName.full_name || paramsOrName.fullName || '').trim(),
            email: (paramsOrName.email || '').trim().toLowerCase(),
            password: paramsOrName.password,
            age: Number(paramsOrName.age) || 25,
            height_cm: Number(paramsOrName.height_cm || paramsOrName.heightCm) || 165.0,
            weight_kg: Number(paramsOrName.weight_kg || paramsOrName.weightKg) || 60.0,
            pcos_diagnosed:
              paramsOrName.pcos_diagnosed ?? paramsOrName.cycle_regularity === 'Irregular',
            phone_number: paramsOrName.phone_number || ''
          }
        : {
            full_name: (paramsOrName || '').trim(),
            email: (email || '').trim().toLowerCase(),
            password,
            age: 25,
            height_cm: 165.0,
            weight_kg: 60.0
          };

    let res;
    try {
      res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      throw new Error('Cannot connect to server. Please ensure the backend service is running.');
    }

    if (!res.ok) {
      const msg = await parseErrorMessage(res, 'Registration failed. Please try again.');
      throw new Error(msg);
    }

    const data = await res.json();
    localStorage.setItem('pcos_token', data.access_token);
    localStorage.setItem('pcos_user', JSON.stringify(data.user));
    return data;
  },

  async signup(data) {
    return this.register(data);
  },

  async verifySession() {
    const token = localStorage.getItem('pcos_token');
    if (!token) return null;
    try {
      const user = await authFetch(`${API_BASE}/auth/me`, { method: 'GET' });
      if (user) {
        localStorage.setItem('pcos_user', JSON.stringify(user));
      }
      return user;
    } catch {
      return null;
    }
  },

  logout() {
    clearStoredSession();
  },

  getUser() {
    const userStr = localStorage.getItem('pcos_user');
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  // ----------------------------------------
  // USER PROFILE
  // ----------------------------------------
  async getProfile() {
    const user = await authFetch(`${API_BASE}/user/profile`, { method: 'GET' }, 'Failed to fetch user profile.');
    localStorage.setItem('pcos_user', JSON.stringify(user));
    return user;
  },

  async updateProfile(profileData) {
    const updated = await authFetch(
      `${API_BASE}/user/profile`,
      {
        method: 'PUT',
        body: JSON.stringify(profileData)
      },
      'Failed to save profile settings.'
    );
    localStorage.setItem('pcos_user', JSON.stringify(updated));
    return updated;
  },

  // ----------------------------------------
  // DASHBOARD SUMMARY AGGREGATOR
  // ----------------------------------------
  async getDashboardSummary() {
    const data = await authFetch(
      `${API_BASE}/analytics/dashboard`,
      { method: 'GET' },
      'Unable to load dashboard summary.'
    );
    const counts = data.counts || {};
    const totalLogs =
      (counts.cycles || 0) +
      (counts.symptoms || 0) +
      (counts.lifestyle || 0) +
      (counts.has_risk ? 1 : 0);

    if (totalLogs === 0) {
      return {
        has_data: false,
        total_logs: 0,
        user_name: data.user?.name || this.getUser()?.full_name || 'User',
        cycle: null,
        today_lifestyle: null,
        active_symptoms: [],
        risk: null,
        latest_insights: [],
        todays_focus: data.todays_focus || [],
        health_tip: data.health_tip || null
      };
    }

    // 1. Cycle overview from backend cycle analytics
    let cycleObj = null;
    if (data.cycle?.has_data) {
      const nextDate = parseLocalIso(data.cycle.next_predicted_start);
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const daysUntilNext =
        typeof data.cycle.days_until_next === 'number'
          ? data.cycle.days_until_next
          : nextDate
          ? Math.max(0, Math.round((nextDate - todayStart) / 86400000))
          : null;
      const historyCount = data.cycle.history?.length || 1;
      cycleObj = {
        current_day: data.cycle.current_cycle_day,
        has_started_cycle: data.cycle.has_started_cycle ?? data.cycle.current_cycle_day > 0,
        current_phase: data.cycle.current_phase,
        cycle_length: data.cycle.active_cycle_length || data.cycle.avg_cycle_length || 21,
        total_cycle_length:
          data.cycle.total_cycle_length ||
          (data.cycle.active_period_duration || 5) + (data.cycle.active_cycle_length || 21),
        period_duration: data.cycle.active_period_duration || data.cycle.avg_period_duration || 5,
        next_period_days: daysUntilNext,
        next_period_date: nextDate
          ? nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          : null,
        regularity: `${data.cycle.active_cycle_length || data.cycle.avg_cycle_length}d gap (${historyCount} cycle${historyCount > 1 ? 's' : ''} tracked)`
      };
    }

    // 2. Active symptoms from latest symptom entry
    const activeSymptoms = [];
    if (data.latest_symptom) {
      const s = data.latest_symptom;
      const defs = [
        { key: 'bloating_severity', name: 'Bloating', color: 'text-amber-700 bg-amber-50' },
        { key: 'fatigue_severity', name: 'Fatigue', color: 'text-teal-700 bg-teal-50' },
        { key: 'acne_severity', name: 'Acne Breakouts', color: 'text-rose-700 bg-rose-50' },
        { key: 'cramps_severity', name: 'Pelvic Cramps', color: 'text-red-700 bg-red-50' },
        { key: 'mood_swings_severity', name: 'Mood Swings', color: 'text-purple-700 bg-purple-50' },
        { key: 'headaches_severity', name: 'Headaches', color: 'text-indigo-700 bg-indigo-50' },
        { key: 'hair_fall_severity', name: 'Hair Fall', color: 'text-emerald-700 bg-emerald-50' },
        { key: 'hirsutism_severity', name: 'Excess Hair', color: 'text-slate-700 bg-slate-100' },
      ];
      defs.forEach((def) => {
        const val = Number(s[def.key] || 0);
        if (val > 0) {
          activeSymptoms.push({ name: def.name, severity: val, color: def.color });
        }
      });
      activeSymptoms.sort((a, b) => b.severity - a.severity);
    }

    // 3. Lifestyle overview from latest entry
    const lifestyleObj = data.today_lifestyle
      ? {
          log_date: data.today_lifestyle.log_date,
          sleep_hours: data.today_lifestyle.sleep_hours ?? 0,
          stress_score: data.today_lifestyle.stress_level ?? 0,
          stress_level: data.today_lifestyle.stress_level ?? 0,
          water_liters: data.today_lifestyle.water_liters ?? 0,
          steps: data.today_lifestyle.steps_count ?? 0,
          activity_minutes: data.today_lifestyle.activity_minutes ?? 0,
          activity_type: data.today_lifestyle.activity_type || ''
        }
      : null;

    // 4. Risk assessment overview from saved DB record (never fabricated if unassessed)
    const riskObj = data.latest_risk
      ? {
          score: data.latest_risk.risk_score,
          level: data.latest_risk.risk_category,
          category: data.latest_risk.risk_category,
          phenotype: data.latest_risk.phenotype || 'Rotterdam Screening',
          guideline: data.latest_risk.phenotype || 'Rotterdam Criteria'
        }
      : null;

    // 5. Dynamic insights derived from real backend numbers
    const insights = [];
    if (lifestyleObj && lifestyleObj.sleep_hours > 0) {
      insights.push({
        tag: 'Sleep Pattern',
        text:
          lifestyleObj.sleep_hours >= 7.5
            ? `Latest sleep log is ${lifestyleObj.sleep_hours}h. Consistent 7.5+ hour sleep supports daytime energy.`
            : `Latest sleep log is ${lifestyleObj.sleep_hours}h. Short sleep often relates to higher next-day fatigue.`
      });
    }
    if (lifestyleObj && lifestyleObj.water_liters > 0) {
      insights.push({
        tag: 'Hydration Log',
        text: `Latest hydration entry recorded ${lifestyleObj.water_liters}L of water intake.`
      });
    }
    if (activeSymptoms.length > 0) {
      insights.push({
        tag: 'Top Recent Symptom',
        text: `Most prominent recent symptom logged is ${activeSymptoms[0].name} (${activeSymptoms[0].severity}/10).`
      });
    }
    if (insights.length === 0) {
      insights.push({
        tag: 'Tracking Active',
        text: 'Continue recording cycle dates, symptoms, and daily habits across multiple days to unlock trend comparisons.'
      });
    }

    return {
      has_data: true,
      total_logs: totalLogs,
      user_name: data.user?.name || this.getUser()?.full_name || 'User',
      cycle: cycleObj,
      today_lifestyle: lifestyleObj,
      active_symptoms: activeSymptoms,
      risk: riskObj,
      latest_insights: insights,
      todays_focus: data.todays_focus || [],
      health_tip: data.health_tip || null
    };
  },

  // ----------------------------------------
  // CYCLE TRACKING
  // ----------------------------------------
  async getCycleLogs() {
    const analytics = await authFetch(
      `${API_BASE}/cycle/analytics`,
      { method: 'GET' },
      'Failed to load cycle history.'
    );

    const history = Array.isArray(analytics.history) ? analytics.history : [];
    if (!analytics.has_data || history.length === 0) {
      return {
        has_data: false,
        history: [],
        current_cycle_day: 0,
        current_phase: 'Awaiting First Period Date',
        predicted_cycle_length: 28,
        regularity_status: 'No cycles recorded yet',
        next_period_estimate: 'Log start date to estimate',
        ovulation_window: 'Log start date to estimate',
        upcoming_events: []
      };
    }

    const nextDate = parseLocalIso(analytics.next_predicted_start);
    const fertStart = parseLocalIso(analytics.fertile_window?.start);
    const fertEnd = parseLocalIso(analytics.fertile_window?.end);

    return {
      has_data: true,
      has_started_cycle: analytics.has_started_cycle ?? analytics.current_cycle_day > 0,
      current_cycle_day: analytics.current_cycle_day,
      current_phase: analytics.current_phase,
      days_until_next: analytics.days_until_next ?? null,
      phase_description: analytics.phase_description,
      predicted_cycle_length: analytics.active_cycle_length || analytics.avg_cycle_length || 21,
      active_cycle_length: analytics.active_cycle_length || analytics.avg_cycle_length || 21,
      total_cycle_length:
        analytics.total_cycle_length ||
        (analytics.active_period_duration || 5) + (analytics.active_cycle_length || 21),
      avg_cycle_length: analytics.avg_cycle_length || 21,
      avg_period_duration: analytics.active_period_duration || analytics.avg_period_duration || 5,
      active_period_duration: analytics.active_period_duration || analytics.avg_period_duration || 5,
      regularity_status:
        history.length > 1
          ? `${analytics.active_period_duration || 5}d period + ${analytics.active_cycle_length || analytics.avg_cycle_length}d gap (avg ${analytics.avg_cycle_length}d gap)`
          : `${analytics.active_period_duration || 5}d period + ${analytics.active_cycle_length || analytics.avg_cycle_length}d gap`,
      next_period_estimate: nextDate
        ? nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'Unavailable',
      ovulation_window:
        fertStart && fertEnd
          ? `${fertStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${fertEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
          : 'Unavailable',
      upcoming_events: analytics.upcoming_events || [],
      history
    };
  },

  async addCycleLog(logData) {
    const cycleLen = Number(logData.cycle_length || logData.length) || 28;
    const durationLen = Number(logData.period_duration || logData.duration) || 5;
    const payload = {
      start_date: logData.start_date,
      end_date: logData.end_date || null,
      period_duration: durationLen,
      cycle_length: cycleLen,
      flow_intensity: logData.flow_intensity || logData.flow || 'Medium',
      cervical_mucus: logData.cervical_mucus || 'Dry / None',
      notes: logData.notes || ''
    };
    return await authFetch(
      `${API_BASE}/cycle/logs`,
      { method: 'POST', body: JSON.stringify(payload) },
      'Failed to save cycle entry.'
    );
  },

  async updateCycleLog(id, logData) {
    const cycleLen = Number(logData.cycle_length || logData.length) || 28;
    const durationLen = Number(logData.period_duration || logData.duration) || 5;
    const payload = {
      start_date: logData.start_date,
      end_date: logData.end_date || null,
      period_duration: durationLen,
      cycle_length: cycleLen,
      flow_intensity: logData.flow_intensity || logData.flow || 'Medium',
      cervical_mucus: logData.cervical_mucus || 'Dry / None',
      notes: logData.notes || ''
    };
    return await authFetch(
      `${API_BASE}/cycle/logs/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      'Failed to update cycle entry.'
    );
  },

  async deleteCycleLog(id) {
    return await authFetch(
      `${API_BASE}/cycle/logs/${id}`,
      { method: 'DELETE' },
      'Failed to delete cycle entry.'
    );
  },

  async clearAllCycleLogs() {
    return await authFetch(
      `${API_BASE}/cycle/logs/all`,
      { method: 'DELETE' },
      'Failed to clear cycle history.'
    );
  },

  // ----------------------------------------
  // SYMPTOMS TRACKING
  // ----------------------------------------
  async getSymptomLogs() {
    const data = await authFetch(
      `${API_BASE}/symptoms/logs`,
      { method: 'GET' },
      'Failed to load symptom logs.'
    );
    if (!Array.isArray(data)) return [];
    // Backend returns newest first; return oldest->newest for consistent chart/trend indexing
    return [...data].reverse().map((item) => ({
      ...item,
      hair_fall_severity: item.hair_fall_severity ?? 0,
      hair_loss_severity: item.hair_fall_severity ?? 0,
      hirsutism_severity: item.hirsutism_severity ?? 0,
    }));
  },

  async addSymptomLog(symptomData) {
    const hairFall = Number(symptomData.hair_fall_severity ?? symptomData.hair_loss_severity ?? 0);
    const payload = {
      log_date: symptomData.log_date || toLocalIso(new Date()),
      acne_severity: Number(symptomData.acne_severity || 0),
      bloating_severity: Number(symptomData.bloating_severity || 0),
      fatigue_severity: Number(symptomData.fatigue_severity || 0),
      cramps_severity: Number(symptomData.cramps_severity || 0),
      mood_swings_severity: Number(symptomData.mood_swings_severity || 0),
      hair_fall_severity: hairFall,
      hair_loss_severity: hairFall,
      hirsutism_severity: Number(symptomData.hirsutism_severity || 0),
      headaches_severity: Number(symptomData.headaches_severity || 0),
      daily_notes: symptomData.daily_notes || ''
    };
    return await authFetch(
      `${API_BASE}/symptoms/logs`,
      { method: 'POST', body: JSON.stringify(payload) },
      'Failed to save symptom log.'
    );
  },

  async deleteSymptomLog(id) {
    return await authFetch(
      `${API_BASE}/symptoms/logs/${id}`,
      { method: 'DELETE' },
      'Failed to delete symptom log.'
    );
  },

  // ----------------------------------------
  // LIFESTYLE TRACKING
  // ----------------------------------------
  async getLifestyleLogs() {
    const data = await authFetch(
      `${API_BASE}/lifestyle/logs`,
      { method: 'GET' },
      'Failed to load lifestyle logs.'
    );
    if (!Array.isArray(data)) return [];
    return [...data].reverse().map((item) => ({
      ...item,
      exercise_type: item.activity_type || 'Morning Yoga',
      exercise_minutes: item.activity_minutes ?? 30,
    }));
  },

  async addLifestyleLog(lifestyleData) {
    const exerciseType = lifestyleData.exercise_type || lifestyleData.activity_type || 'Zone 2 Walking';
    const exerciseMinutes = Number(lifestyleData.exercise_minutes ?? lifestyleData.activity_minutes ?? 30);
    const payload = {
      log_date: lifestyleData.log_date || toLocalIso(new Date()),
      sleep_hours: Number(lifestyleData.sleep_hours ?? 7.5),
      sleep_quality: lifestyleData.sleep_quality || 'Good',
      activity_type: exerciseType,
      activity_minutes: exerciseMinutes,
      exercise_type: exerciseType,
      exercise_minutes: exerciseMinutes,
      water_liters: Number(lifestyleData.water_liters ?? 1.8),
      stress_level: Number(lifestyleData.stress_level ?? 4),
      steps_count: Number(lifestyleData.steps_count ?? 0),
      diet_type: lifestyleData.diet_type || 'Low-GI & Balanced',
      sugar_g: lifestyleData.sugar_g !== undefined ? Number(lifestyleData.sugar_g) : undefined,
      protein_g: lifestyleData.protein_g !== undefined ? Number(lifestyleData.protein_g) : undefined,
      is_exam_period: Boolean(lifestyleData.is_exam_period),
    };
    return await authFetch(
      `${API_BASE}/lifestyle/logs`,
      { method: 'POST', body: JSON.stringify(payload) },
      'Failed to save lifestyle log.'
    );
  },

  async deleteLifestyleLog(id) {
    return await authFetch(
      `${API_BASE}/lifestyle/logs/${id}`,
      { method: 'DELETE' },
      'Failed to delete lifestyle log.'
    );
  },

  // ----------------------------------------
  // RISK ASSESSMENT & ROTTERDAM EVALUATION
  // ----------------------------------------
  async getRiskAssessment() {
    const data = await authFetch(
      `${API_BASE}/risk-assessment/latest`,
      { method: 'GET' },
      'Failed to load risk assessment.'
    );
    if (data && data.id) {
      return normalizeRiskRecord(data, this.getUser() || {});
    }
    return null;
  },

  async getRiskHistory() {
    const records = await authFetch(
      `${API_BASE}/risk-assessment/history`,
      { method: 'GET' },
      'Failed to load assessment history.'
    );
    if (!Array.isArray(records)) return [];
    const user = this.getUser() || {};
    return records.map((r) => normalizeRiskRecord(r, user));
  },

  async calculateRisk(assessmentData) {
    const user = this.getUser() || {};
    const bmi =
      user.weight_kg && user.height_cm
        ? Number((user.weight_kg / ((user.height_cm / 100) ** 2)).toFixed(1))
        : 22.0;

    const crit1 = Boolean(assessmentData.irregular_cycles);
    const crit2 = Boolean(assessmentData.hirsutism_or_acne);

    const saved = await authFetch(
      `${API_BASE}/risk-assessment/calculate`,
      {
        method: 'POST',
        body: JSON.stringify({
          ...assessmentData,
          avg_cycle_length: crit1 ? 42 : 28,
          bmi,
          excessive_hair_growth: crit2,
          adult_acne: crit2,
          insulin_resistance: Boolean(assessmentData.insulin_resistance_symptoms),
          family_history: Boolean(assessmentData.family_history_pcos)
        })
      },
      'Failed to calculate and save assessment.'
    );
    return normalizeRiskRecord(saved, user);
  },

  // ----------------------------------------
  // ANALYTICS OVERVIEW (Real Backend Engine)
  // ----------------------------------------
  async getAnalyticsOverview() {
    const [cycleAnalytics, symptomAnalytics, lifestyleSummary] = await Promise.all([
      authFetch(`${API_BASE}/cycle/analytics`, { method: 'GET' }, 'Failed to fetch cycle analytics.'),
      authFetch(`${API_BASE}/symptoms/analytics`, { method: 'GET' }, 'Failed to fetch symptom analytics.'),
      authFetch(`${API_BASE}/lifestyle/summary`, { method: 'GET' }, 'Failed to fetch lifestyle summary.'),
    ]);

    const hasSymptoms = Boolean(symptomAnalytics?.has_data && symptomAnalytics.total_logs > 0);
    const hasLifestyle = Boolean(lifestyleSummary?.has_data);
    const hasCycles = Boolean(cycleAnalytics?.has_data);
    const hasData = hasSymptoms || hasLifestyle || hasCycles;

    const symptomTrends = (symptomAnalytics?.trends || []).map((t) => {
      const parsed = parseLocalIso(t.date);
      return {
        rawDate: t.date,
        date: parsed
          ? parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          : t.date,
        bloating: t.bloating || 0,
        fatigue: t.fatigue || 0,
        acne: t.acne || 0,
        cramps: t.cramps || 0,
        mood_swings: t.mood_swings || 0,
      };
    });

    return {
      has_data: hasData,
      has_symptoms: hasSymptoms,
      has_lifestyle: hasLifestyle,
      has_cycles: hasCycles,
      cycle: cycleAnalytics,
      symptoms: symptomAnalytics,
      lifestyle: lifestyleSummary,
      correlations: lifestyleSummary?.correlations || null,
      exam_stress_analysis: lifestyleSummary?.exam_stress_analysis || null,
      symptom_trends: symptomTrends,
      lifestyle_trends: lifestyleSummary?.lifestyle_trends || [],
    };
  },

  // ----------------------------------------
  // RECOMMENDATIONS
  // ----------------------------------------
  async getRecommendations() {
    const res = await fetch(`${API_BASE}/recommendations`, { method: 'GET' });
    if (!res.ok) return [];
    return await res.json();
  },

  // ----------------------------------------
  // DOCTOR REPORT EXPORT
  // ----------------------------------------
  async getDoctorReport() {
    const [profile, cycleAnalytics, symptomAnalytics, lifestyleSummary, riskData, riskHistory] = await Promise.all([
      authFetch(`${API_BASE}/user/profile`, { method: 'GET' }, 'Failed to load profile.'),
      authFetch(`${API_BASE}/cycle/analytics`, { method: 'GET' }, 'Failed to load cycle analytics.'),
      authFetch(`${API_BASE}/symptoms/analytics`, { method: 'GET' }, 'Failed to load symptom analytics.'),
      authFetch(`${API_BASE}/lifestyle/summary`, { method: 'GET' }, 'Failed to load lifestyle summary.'),
      this.getRiskAssessment(),
      this.getRiskHistory().catch(() => []),
    ]);

    const cycleHistory = cycleAnalytics?.history || [];
    const symptomCount = symptomAnalytics?.total_logs || 0;
    const hasData = cycleHistory.length > 0 || symptomCount > 0 || Boolean(lifestyleSummary?.has_data) || riskData !== null;

    const topSymptoms = (symptomAnalytics?.all_symptoms || [])
      .filter((s) => s.severity > 0)
      .slice(0, 5)
      .map((s) => ({
        name: s.name,
        severity: `${s.severity}/10 avg`,
        frequency: `${s.percentage}% of entries`
      }));

    const bmi =
      profile.weight_kg && profile.height_cm
        ? Number((profile.weight_kg / ((profile.height_cm / 100) ** 2)).toFixed(1))
        : null;

    return {
      has_data: hasData,
      patient_name: profile.full_name || 'Patient',
      patient_age: profile.age || null,
      patient_bmi: bmi,
      pcos_diagnosed: Boolean(profile.pcos_diagnosed),
      medical_history: profile.medical_history || '',
      profile,
      cycle_analytics: cycleAnalytics,
      symptom_analytics: symptomAnalytics,
      lifestyle_analytics: lifestyleSummary,
      risk_assessment: riskData,
      risk_history: Array.isArray(riskHistory) ? riskHistory : [],
      cycle_summary: cycleAnalytics?.has_data
        ? {
            average_length: cycleAnalytics.total_cycle_length || cycleAnalytics.avg_cycle_length,
            regularity:
              cycleHistory.length > 1
                ? `Variance ${cycleAnalytics.cycle_variance} days (${cycleAnalytics.regularity_score}/100)`
                : 'Single cycle recorded',
            total_cycles: cycleHistory.length,
            next_estimate: cycleAnalytics.next_predicted_start
          }
        : null,
      rotterdam_evaluation: riskData
        ? {
            phenotype: riskData.phenotype,
            criteria_met: `${riskData.criteria_count} of 3 primary signs reported`,
            risk_score: riskData.risk_score,
            risk_category: riskData.risk_category,
            assessment_date: riskData.assessment_date
          }
        : null,
      top_symptoms: topSymptoms,
      lifestyle_summary: lifestyleSummary?.has_data
        ? {
            avg_sleep: lifestyleSummary.avg_sleep_monthly,
            avg_stress: lifestyleSummary.avg_stress,
            avg_water: lifestyleSummary.avg_water,
            avg_activity: lifestyleSummary.avg_activity,
            wellness_score: lifestyleSummary.wellness_score
          }
        : null
    };
  },

  async getSavedReports() {
    return await authFetch(`${API_BASE}/reports`, { method: 'GET' }, 'Failed to fetch saved reports.');
  },

  async generateReport(title = 'Health Consultation Summary', report_type = 'Consultation Summary') {
    return await authFetch(
      `${API_BASE}/reports/generate`,
      {
        method: 'POST',
        body: JSON.stringify({ title, report_type })
      },
      'Failed to save consultation report.'
    );
  },

  async deleteReport(id) {
    return await authFetch(
      `${API_BASE}/reports/${id}`,
      { method: 'DELETE' },
      'Failed to delete report.'
    );
  },

  // ----------------------------------------
  // CONTACT US
  // ----------------------------------------
  async submitContact(contactData) {
    let res;
    try {
      res = await fetch(`${API_BASE}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactData)
      });
    } catch {
      throw new Error('Could not reach the server. Please check your connection and try again.');
    }
    if (!res.ok) {
      const msg = await parseErrorMessage(res, 'Could not send message. Please try again.');
      throw new Error(msg);
    }
    return await res.json();
  }
};
