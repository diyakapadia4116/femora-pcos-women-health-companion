import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Utensils,
  Dumbbell,
  Moon,
  Leaf,
  Clock,
  AlertTriangle,
  Zap,
  Droplet,
  Info,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { api } from '../services/api';
import PageContainer from '../components/PageContainer';

const TABS = [
  { id: 'nutrition', label: 'Nutrition', icon: Utensils },
  { id: 'fitness', label: 'Movement', icon: Dumbbell },
  { id: 'stress', label: 'Sleep & Stress', icon: Moon },
  { id: 'supplements', label: 'Evidence Notes', icon: Leaf },
];

const MEALS = {
  veg: [
    {
      meal: 'Breakfast',
      time: '8:00 - 9:00 AM',
      title: 'Vegetable Oats Upma or Moong Dal Chilla',
      desc: 'Oats cooked with mixed vegetables or 2-3 moong dal chillas with mint chutney and a cup of herbal tea.',
      benefit: 'Provides steady fiber and plant protein to avoid early morning blood sugar swings.'
    },
    {
      meal: 'Lunch',
      time: '12:30 - 1:30 PM',
      title: 'Lentil Dal, Green Vegetables & Whole Grains',
      desc: '1-2 whole-wheat rotis or brown rice paired with dal (masoor, moong, or chana) and leafy greens.',
      benefit: 'Balanced protein and fiber support satiety and steady energy through the afternoon.'
    },
    {
      meal: 'Afternoon Snack',
      time: '4:00 - 5:00 PM',
      title: 'Roasted Chickpeas or Apple with Pumpkin Seeds',
      desc: 'A small bowl of roasted chana OR sliced fruit with a tablespoon of pumpkin seeds or walnuts.',
      benefit: 'Combines fiber and healthy fats to curb late-afternoon cravings.'
    },
    {
      meal: 'Dinner',
      time: '7:00 - 8:00 PM',
      title: 'Paneer or Kidney Beans with Fresh Salad',
      desc: 'Lightly cooked paneer or rajma paired with roasted vegetables and a crisp green salad.',
      benefit: 'Protein-rich evening meal without heavy refined carbohydrates.'
    }
  ],
  nonveg: [
    {
      meal: 'Breakfast',
      time: '8:00 - 9:00 AM',
      title: 'Eggs with Spinach and Whole-Grain Toast',
      desc: '2 boiled or scrambled eggs with sauteed spinach, tomatoes, and optional herbal tea.',
      benefit: 'High morning protein supports stable satiety and steady focus.'
    },
    {
      meal: 'Lunch',
      time: '12:30 - 1:30 PM',
      title: 'Grilled Chicken or Fish with Lentils & Salad',
      desc: 'Lean grilled chicken or fish served alongside dal and greens dressed with olive oil.',
      benefit: 'Supplies protein and omega-3 fatty acids while maintaining a lower glycemic load.'
    },
    {
      meal: 'Afternoon Snack',
      time: '4:00 - 5:00 PM',
      title: 'Boiled Egg or Mixed Nuts with Berries',
      desc: '1 boiled egg OR a small handful of almonds and walnuts paired with berries.',
      benefit: 'Avoids refined sugar spikes between meals.'
    },
    {
      meal: 'Dinner',
      time: '7:00 - 8:00 PM',
      title: 'Baked Fish or Chicken with Roasted Vegetables',
      desc: 'Grilled fish or chicken with broccoli, bell peppers, and moderate complex carbs.',
      benefit: 'Light, nutrient-dense dinner supporting comfortable overnight digestion.'
    }
  ]
};

const getWorkoutSuggestion = (steps, stress, fatigue) => {
  if (fatigue >= 7 || stress >= 7) return 'gentle';
  if (steps >= 8000) return 'strength';
  return 'walking';
};

export default function PersonalizedPathPage({ onShowToast }) {
  const [activeTab, setActiveTab] = useState('nutrition');
  const tabRefs = useRef([]);
  const [dietPref, setDietPref] = useState(
    () => localStorage.getItem('pcos_diet_pref') || 'veg'
  );
  const [dashboard, setDashboard] = useState(null);
  const [lifestyle, setLifestyle] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [d, recs] = await Promise.all([
        api.getDashboardSummary().catch(() => null),
        api.getRecommendations().catch(() => [])
      ]);
      if (d) {
        setDashboard(d);
        if (d.today_lifestyle) setLifestyle(d.today_lifestyle);
      }
      if (Array.isArray(recs)) setRecommendations(recs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveDietPref = (pref) => {
    setDietPref(pref);
    localStorage.setItem('pcos_diet_pref', pref);
    if (onShowToast) {
      onShowToast(`Dietary preference updated: ${pref === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}`);
    }
  };

  const sleepHrs = lifestyle?.sleep_hours ?? null;
  const stressScore = lifestyle?.stress_score ?? null;
  const waterL = lifestyle?.water_liters ?? null;
  const steps = lifestyle?.steps ? Number(lifestyle.steps) : null;
  const activeSymptoms = Array.isArray(dashboard?.active_symptoms) ? dashboard.active_symptoms : [];
  const hasBloating = activeSymptoms.some((s) => s.name?.toLowerCase().includes('bloat'));
  const hasFatigue = activeSymptoms.some((s) => s.name?.toLowerCase().includes('fatig') || s.name?.toLowerCase().includes('tired'));
  const hasAcne = activeSymptoms.some((s) => s.name?.toLowerCase().includes('acne') || s.name?.toLowerCase().includes('skin'));
  const cyclePhase = dashboard?.cycle?.current_phase || null;
  const cycleDay = dashboard?.cycle?.current_day || null;

  const workoutType = getWorkoutSuggestion(steps, stressScore, hasFatigue ? 8 : 3);
  const meals = MEALS[dietPref] || MEALS.veg;

  const selectTab = (tabId, idx) => {
    setActiveTab(tabId);
    tabRefs.current[idx]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    selectTab(TABS[nextIdx].id, nextIdx);
    tabRefs.current[nextIdx]?.focus();
  };

  if (loading && !dashboard && recommendations.length === 0) {
    return (
      <PageContainer className="animate-pulse">
        <div aria-busy="true" className="space-y-6">
          <div className="h-32 bg-white rounded-3xl border border-slate-200/80" />
          <div className="h-12 w-full max-w-md bg-white rounded-2xl border border-slate-200/80" />
          <div className="h-80 bg-white rounded-3xl border border-slate-200/80" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-rose-700 px-3 py-1 bg-rose-50 rounded-full border border-rose-100">
          Lifestyle Guidance
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
          Personalized Wellness Guide
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Practical meal ideas, activity options, sleep routines, and discussion topics tailored to your logged context. Not medical advice.
          {cyclePhase && (
            <span className="ml-1 font-semibold text-teal-700">
              Current phase estimate: {cyclePhase}{cycleDay ? ` (Day ${cycleDay})` : ''}.
            </span>
          )}
        </p>

        {dashboard?.has_data && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {sleepHrs !== null && (
              <div className={`p-3 rounded-2xl flex items-center gap-2 text-xs font-medium ${sleepHrs < 6 ? 'bg-rose-50 border border-rose-100 text-rose-800' : 'bg-emerald-50 border border-emerald-100 text-emerald-800'}`}>
                <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{sleepHrs < 6 ? `Logged sleep: ${sleepHrs} hrs. Consider prioritizing earlier rest.` : `Logged sleep: ${sleepHrs} hrs.`}</span>
              </div>
            )}
            {stressScore !== null && (
              <div className={`p-3 rounded-2xl flex items-center gap-2 text-xs font-medium ${stressScore >= 7 ? 'bg-amber-50 border border-amber-100 text-amber-800' : 'bg-teal-50 border border-teal-100 text-teal-800'}`}>
                <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{stressScore >= 7 ? 'Elevated stress logged. Gentle movement and rest may help.' : 'Stress score is within moderate/calm range.'}</span>
              </div>
            )}
            {waterL !== null && (
              <div className={`p-3 rounded-2xl flex items-center gap-2 text-xs font-medium ${waterL < 2 ? 'bg-sky-50 border border-sky-100 text-sky-800' : 'bg-teal-50 border border-teal-100 text-teal-800'}`}>
                <Droplet className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{waterL < 2 ? `Hydration logged at ${waterL}L. Consider steady water intake.` : `Hydration logged: ${waterL}L.`}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tab Navigation: horizontal snap scroller on phones, wraps from sm+ */}
      <div
        role="tablist"
        aria-label="Wellness plan sections"
        className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:gap-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              ref={(el) => { tabRefs.current[idx] = el; }}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectTab(tab.id, idx)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`shrink-0 snap-start min-h-[44px] flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-teal-700 text-white shadow-md shadow-teal-700/20'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* NUTRITION TAB */}
      {activeTab === 'nutrition' && (
        <div
          id="panel-nutrition"
          role="tabpanel"
          aria-labelledby="tab-nutrition"
          className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8"
        >
          <div className="xl:col-span-8 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6 min-w-0">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Sample Low-GI Daily Meal Structure</h2>
              <p className="text-xs text-slate-500 mt-1">Select a dietary preference to customize examples:</p>
              <div className="flex flex-wrap gap-3 mt-3">
                <button
                  type="button"
                  onClick={() => saveDietPref('veg')}
                  aria-pressed={dietPref === 'veg'}
                  className={`femora-chip rounded-xl px-5 py-2.5 font-bold ${
                    dietPref === 'veg' ? 'bg-emerald-600 text-white border-emerald-600 shadow' : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <Leaf className="w-4 h-4" aria-hidden="true" />
                  <span>Vegetarian</span>
                </button>
                <button
                  type="button"
                  onClick={() => saveDietPref('nonveg')}
                  aria-pressed={dietPref === 'nonveg'}
                  className={`femora-chip rounded-xl px-5 py-2.5 font-bold ${
                    dietPref === 'nonveg' ? 'bg-rose-600 text-white border-rose-600 shadow' : 'bg-white text-slate-600 border-slate-200 hover:border-rose-400'
                  }`}
                >
                  <Utensils className="w-4 h-4" aria-hidden="true" />
                  <span>Non-Vegetarian</span>
                </button>
              </div>
            </div>

            {(hasBloating || hasAcne) && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-xs text-amber-900 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Symptom-Aware Food Notes</span>
                </div>
                <ul className="list-disc pl-5 space-y-1">
                  {hasBloating && <li>Bloating logged: smaller portions, warm cooked vegetables, and limiting carbonated drinks may improve comfort.</li>}
                  {hasAcne && <li>Acne breakouts logged: pairing carbohydrates with fiber/protein and limiting high-sugar foods may help stabilize glycemic load.</li>}
                </ul>
              </div>
            )}

            <div className="space-y-4">
              {meals.map((item, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 hover:border-teal-200 transition-colors">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[11px] font-bold text-teal-700 uppercase tracking-wider">{item.meal}</span>
                    <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      <span>{item.time}</span>
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  <p className="text-[11px] text-teal-800 font-medium pt-1">Note: {item.benefit}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-4 space-y-6 min-w-0">
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Seed Rotation Example</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Common culinary fiber and seed additions organized by phase window:
              </p>
              <div className={`p-4 rounded-2xl space-y-2 ${!cycleDay || cycleDay <= 14 ? 'bg-teal-50/70 border border-teal-200/80' : 'bg-slate-50 border border-slate-200'}`}>
                <span className="text-[11px] font-bold text-teal-800 uppercase">
                  Days 1 to 14 {cycleDay && cycleDay <= 14 ? '(Current window)' : ''}
                </span>
                <h4 className="text-xs font-bold text-slate-900">Flaxseeds &amp; Pumpkin Seeds</h4>
                <p className="text-xs text-slate-600 leading-relaxed">1 tablespoon added to breakfast or salads provides dietary lignans, fiber, and zinc.</p>
              </div>
              <div className={`p-4 rounded-2xl space-y-2 ${cycleDay && cycleDay > 14 ? 'bg-rose-50/70 border border-rose-200/80' : 'bg-slate-50 border border-slate-200'}`}>
                <span className="text-[11px] font-bold text-slate-600 uppercase">
                  Days 15 onwards {cycleDay && cycleDay > 14 ? '(Current window)' : ''}
                </span>
                <h4 className="text-xs font-bold text-slate-800">Sesame &amp; Sunflower Seeds</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Provides vitamin E, magnesium, and healthy fats as part of regular meals.</p>
              </div>
              <p className="text-[11px] text-slate-500">Culinary habit only; not a substitute for clinical therapy.</p>
            </div>

            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-rose-100 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-rose-800">Foods to Moderate</h3>
              <ul className="space-y-2 text-xs text-slate-600">
                {[
                  'Sugar-sweetened beverages and juices',
                  'Refined white-flour pastries and breads',
                  'Ultra-processed packaged snacks',
                  'Deep-fried foods',
                  'Excessive alcohol intake'
                ].map((f, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* FITNESS TAB */}
      {activeTab === 'fitness' && (
        <div id="panel-fitness" role="tabpanel" aria-labelledby="tab-fitness" className="space-y-6">
          <div className={`p-5 rounded-2xl border text-xs sm:text-sm font-medium ${
            workoutType === 'gentle'
              ? 'bg-indigo-50 border-indigo-100 text-indigo-800'
              : workoutType === 'strength'
              ? 'bg-teal-50 border-teal-100 text-teal-800'
              : 'bg-emerald-50 border-emerald-100 text-emerald-800'
          }`}>
            {dashboard?.has_data ? (
              <>
                {workoutType === 'gentle' && 'Higher fatigue or stress was recently logged. Gentle mobility, restorative stretching, or an easy walk are prioritized over intense training.'}
                {workoutType === 'strength' && 'Consistent daily movement logged. Light resistance training helps support muscle glucose uptake.'}
                {workoutType === 'walking' && 'A steady 30-minute walk (especially after a meal) is a practical baseline activity for PCOS management.'}
              </>
            ) : (
              'Consistent, moderate movement supports overall energy and metabolic health without overtaxing recovery.'
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            <div className={`p-6 bg-white rounded-3xl border shadow-xs space-y-4 ${workoutType === 'strength' ? 'border-teal-300 ring-2 ring-teal-100' : 'border-slate-200/80'}`}>
              <div className="flex justify-between items-center gap-2">
                <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">Option 1: Strength</span>
                {workoutType === 'strength' && <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">Suggested</span>}
              </div>
              <h3 className="text-lg font-bold text-slate-900">Home Resistance Exercises</h3>
              <p className="text-xs text-slate-600 leading-relaxed">Bodyweight squats, lunges, glute bridges, and wall/mat push-ups for 20-30 minutes, 2-3 times per week.</p>
              <div className="p-3 bg-teal-50 rounded-xl text-xs text-teal-800 font-medium">Focus: Building lean muscle supports insulin sensitivity.</div>
            </div>

            <div className={`p-6 bg-white rounded-3xl border shadow-xs space-y-4 ${workoutType === 'walking' ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-slate-200/80'}`}>
              <div className="flex justify-between items-center gap-2">
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Option 2: Walking</span>
                {workoutType === 'walking' && <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">Suggested</span>}
              </div>
              <h3 className="text-lg font-bold text-slate-900">Daily 30-Minute Walk</h3>
              <p className="text-xs text-slate-600 leading-relaxed">Comfortable-pace walking after lunch or dinner supports digestion and steady blood sugar without high physical strain.</p>
              <div className="p-3 bg-emerald-50 rounded-xl text-xs text-emerald-800 font-medium">Focus: Easy to maintain consistently across cycle phases.</div>
            </div>

            <div className={`p-6 bg-white rounded-3xl border shadow-xs space-y-4 ${workoutType === 'gentle' ? 'border-purple-300 ring-2 ring-purple-100' : 'border-slate-200/80'}`}>
              <div className="flex justify-between items-center gap-2">
                <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">Option 3: Mobility</span>
                {workoutType === 'gentle' && <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">Suggested</span>}
              </div>
              <h3 className="text-lg font-bold text-slate-900">Restorative Yoga &amp; Stretching</h3>
              <p className="text-xs text-slate-600 leading-relaxed">15-20 minutes of gentle hip/back stretches during higher fatigue, cramping, or high-stress weeks.</p>
              <div className="p-3 bg-purple-50 rounded-xl text-xs text-purple-800 font-medium">Focus: Supports recovery and relaxation.</div>
            </div>
          </div>
        </div>
      )}

      {/* STRESS & SLEEP TAB */}
      {activeTab === 'stress' && (
        <div
          id="panel-stress"
          role="tabpanel"
          aria-labelledby="tab-stress"
          className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">Sleep Hygiene &amp; Stress Management</h2>
            <p className="text-xs text-slate-500 mt-1">Consistent sleep schedules and brief calming breaks support daily recovery.</p>
          </div>

          {stressScore !== null && stressScore >= 7 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>Your latest stress log is {stressScore}/10. Consider taking a brief breathing pause and protecting tonight&apos;s sleep schedule.</span>
            </div>
          )}

          {sleepHrs !== null && sleepHrs < 6 && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium flex items-center gap-2">
              <Moon className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
              <span>Your latest sleep log is {sleepHrs} hours. Aiming for a steady 7-8 hour sleep routine helps reduce next-day fatigue.</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-2">
              <h3 className="text-xs font-bold text-indigo-800 uppercase tracking-wider">Slow Breathing Break</h3>
              <p className="text-xs text-slate-700 leading-relaxed">Inhale gently for 4 seconds and exhale slowly for 6-8 seconds for 3-5 minutes before bed to support wind-down.</p>
              <p className="text-[11px] text-indigo-700 font-semibold">Best before sleep or during busy study blocks</p>
            </div>
            <div className="p-5 rounded-2xl bg-teal-50/70 border border-teal-100 space-y-2">
              <h3 className="text-xs font-bold text-teal-800 uppercase tracking-wider">Caffeine Timing</h3>
              <p className="text-xs text-slate-700 leading-relaxed">Pair morning tea/coffee with breakfast rather than an empty stomach, and avoid caffeine after early afternoon to protect sleep depth.</p>
              <p className="text-[11px] text-teal-700 font-semibold">Limit afternoon caffeine</p>
            </div>
            <div className="p-5 rounded-2xl bg-rose-50/70 border border-rose-100 space-y-2">
              <h3 className="text-xs font-bold text-rose-800 uppercase tracking-wider">Evening Screen Curfew</h3>
              <p className="text-xs text-slate-700 leading-relaxed">Dim overhead lights and reduce bright screen exposure 45-60 minutes before bed in a cool, quiet room.</p>
              <p className="text-[11px] text-rose-700 font-semibold">Consistent bedtime target</p>
            </div>
          </div>
        </div>
      )}

      {/* SUPPLEMENTS / EVIDENCE NOTES TAB */}
      {activeTab === 'supplements' && (
        <div id="panel-supplements" role="tabpanel" aria-labelledby="tab-supplements" className="space-y-6">
          <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-amber-900 leading-relaxed">
              <strong>Informational Reference Only:</strong> Always discuss supplements, dosages, and potential lab testing with your doctor or registered dietitian before starting anything new.
            </p>
          </div>

          {(hasFatigue || hasAcne || hasBloating) && (
            <div className="p-4 rounded-2xl bg-teal-50 border border-teal-100 text-xs text-teal-900 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Info className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span>Topics to discuss with your clinician based on recent logs:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1">
                {hasFatigue && <li>Ask about checking iron/ferritin, Vitamin B12, Vitamin D, and thyroid markers for fatigue.</li>}
                {hasAcne && <li>Discuss androgen markers and dietary options such as spearmint tea alongside skincare guidance.</li>}
                {hasBloating && <li>Discuss fiber pacing, hydration, and meal timing for digestive comfort.</li>}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {(recommendations.length > 0
              ? recommendations.map((r) => ({
                  name: r.title,
                  badge: r.category,
                  meta: r.scientific_basis,
                  desc: r.description
                }))
              : [
                  {
                    name: 'Myo-Inositol & D-Chiro Inositol',
                    badge: 'Metabolic',
                    meta: 'Commonly studied for insulin signaling in PCOS.',
                    desc: 'Discuss appropriate dosing and ratio with your healthcare provider.'
                  },
                  {
                    name: 'Vitamin D3',
                    badge: 'Lab Check',
                    meta: 'Deficiency is frequently checked via bloodwork.',
                    desc: 'Ask your physician for a serum 25-OH Vitamin D test before supplementing.'
                  },
                  {
                    name: 'Magnesium Glycinate',
                    badge: 'Rest & Recovery',
                    meta: 'Often discussed for sleep support and cramping comfort.',
                    desc: 'Review appropriate evening intake with a healthcare professional.'
                  },
                  {
                    name: 'Spearmint Herbal Tea',
                    badge: 'Dietary',
                    meta: 'Explored in small trials for mild androgenic support.',
                    desc: 'Two cups daily of plain brewed spearmint tea as part of fluid intake.'
                  }
                ]
            ).map((item, idx) => (
              <div key={idx} className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full shrink-0">
                    {item.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                {item.meta && (
                  <p className="text-[11px] font-medium text-teal-800 pt-1 flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item.meta}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </PageContainer>
  );
}
