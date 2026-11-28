import datetime
import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional

def calculate_cycle_analytics(cycle_logs: List[Any], user_created_at: Optional[datetime.datetime] = None) -> Dict[str, Any]:
    """
    Data Science Cycle Prediction & Phase Analytics Engine.
    Uses historical cycle intervals, moving averages, and variance modeling to forecast
    period start, ovulation window, and active hormonal phase.
    """
    today = datetime.date.today()

    if not cycle_logs:
        return {
            "has_data": False,
            "has_started_cycle": False,
            "current_cycle_day": 0,
            "current_phase": "Awaiting First Period Date",
            "phase_description": "Log your period start date to calculate your active hormonal cycle day and personalized predictions.",
            "avg_cycle_length": 21,
            "active_cycle_length": 21,
            "total_cycle_length": 26,
            "avg_period_duration": 5,
            "active_period_duration": 5,
            "cycle_variance": 0.0,
            "regularity_score": 0,
            "days_until_next": None,
            "last_period_start": None,
            "next_predicted_start": None,
            "ovulation_predicted_date": None,
            "fertile_window": {
                "start": None,
                "end": None
            },
            "upcoming_events": [],
            "history": []
        }

    sorted_logs = sorted(cycle_logs, key=lambda x: x.start_date, reverse=True)
    started_logs = [c for c in sorted_logs if c.start_date and c.start_date <= today]
    upcoming_logs = sorted(
        [c for c in cycle_logs if c.start_date and c.start_date > today],
        key=lambda x: x.start_date,
    )
    reference_log = started_logs[0] if started_logs else sorted_logs[0]

    # Note: c.cycle_length stores the gap in days AFTER the period bleeding ends
    # (counting starts from the next day after last bleeding day).
    gap_lengths = [c.cycle_length for c in cycle_logs if c.cycle_length and c.cycle_length > 0]
    durations = [c.period_duration for c in cycle_logs if c.period_duration and c.period_duration > 0]

    avg_gap_length = int(np.round(np.mean(gap_lengths))) if gap_lengths else (reference_log.cycle_length if reference_log.cycle_length and reference_log.cycle_length > 0 else 21)
    avg_period_duration = int(np.round(np.mean(durations))) if durations else (reference_log.period_duration if reference_log.period_duration and reference_log.period_duration > 0 else 5)
    active_gap_length = (
        reference_log.cycle_length
        if reference_log.cycle_length and reference_log.cycle_length > 0
        else avg_gap_length
    )
    active_period_duration = (
        reference_log.period_duration
        if reference_log.period_duration and reference_log.period_duration > 0
        else avg_period_duration
    )
    total_cycle_length = active_period_duration + active_gap_length
    total_spans = [
        (c.period_duration if c.period_duration and c.period_duration > 0 else 5)
        + (c.cycle_length if c.cycle_length and c.cycle_length > 0 else 21)
        for c in cycle_logs
    ]
    cycle_variance = float(np.round(np.std(total_spans), 1)) if len(total_spans) > 1 else 0.0
    regularity_score = max(30, min(98, int(100 - (cycle_variance * 7.5)))) if len(total_spans) > 1 else 95

    if started_logs:
        last_start = started_logs[0].start_date
        has_started_cycle = True
        days_since_start = (today - last_start).days
        current_cycle_day = days_since_start + 1
        # Counting gap from the next day after last bleeding day:
        # next_start = last_start + period_duration (next clean day) + gap_length
        next_cycle_start = (
            upcoming_logs[0].start_date
            if upcoming_logs
            else (last_start + datetime.timedelta(days=total_cycle_length))
        )

        # Determine Hormonal Phase using full cycle span (period + gap)
        ovulation_window_start = max(active_period_duration + 1, total_cycle_length - 16)
        ovulation_window_end = max(ovulation_window_start + 1, total_cycle_length - 12)

        if current_cycle_day <= active_period_duration:
            phase = "Menstrual Phase"
            phase_desc = "Your body is shedding the uterine lining. Rest, gentle hydration, and iron-rich foods support recovery."
        elif current_cycle_day < ovulation_window_start:
            phase = "Follicular Phase"
            phase_desc = "Estrogen is rising. Energy levels and focus are expected to peak. Great time for cardio and creative work."
        elif ovulation_window_start <= current_cycle_day <= ovulation_window_end:
            phase = "Ovulatory Phase"
            phase_desc = "LH surge and ovulation window. Highest chance of conception. Metabolic energy is elevated."
        else:
            phase = "Luteal Phase"
            phase_desc = "Progesterone rises. You may experience increased appetite or mild PMS. Prioritize magnesium and calming routines."
        last_period_start_iso = last_start.isoformat()
    else:
        # Only future period date(s) logged so far — do not mislabel today as Day 1 / Menstrual Phase
        has_started_cycle = False
        next_cycle_start = upcoming_logs[0].start_date
        days_until = (next_cycle_start - today).days
        current_cycle_day = 0
        phase = "Upcoming Period"
        phase_desc = (
            f"Your scheduled period starts on {next_cycle_start.strftime('%B %d, %Y')} "
            f"(in {days_until} day{'s' if days_until != 1 else ''}). "
            "Log a past period start date to calculate today's active cycle day and phase."
        )
        last_period_start_iso = None

    # Ovulation prediction (typically 14 days before next cycle)
    ovulation_date = next_cycle_start - datetime.timedelta(days=14)
    fertile_window_start = ovulation_date - datetime.timedelta(days=4)
    fertile_window_end = ovulation_date + datetime.timedelta(days=1)
    days_until_next = max(0, (next_cycle_start - today).days)

    history = [
        {
            "id": c.id,
            "start_date": c.start_date.isoformat() if c.start_date else None,
            "end_date": c.end_date.isoformat() if c.end_date else None,
            "cycle_length": c.cycle_length,
            "period_duration": c.period_duration,
            "total_cycle_length": (
                (c.period_duration if c.period_duration and c.period_duration > 0 else 5)
                + (c.cycle_length if c.cycle_length and c.cycle_length > 0 else 21)
            ),
            "flow_intensity": c.flow_intensity,
            "cervical_mucus": c.cervical_mucus,
            "notes": c.notes,
        }
        for c in sorted_logs
    ]

    return {
        "has_data": True,
        "has_started_cycle": has_started_cycle,
        "current_cycle_day": current_cycle_day,
        "current_phase": phase,
        "phase_description": phase_desc,
        "avg_cycle_length": avg_gap_length,
        "active_cycle_length": active_gap_length,
        "total_cycle_length": total_cycle_length,
        "avg_period_duration": avg_period_duration,
        "active_period_duration": active_period_duration,
        "cycle_variance": cycle_variance,
        "regularity_score": regularity_score,
        "days_until_next": days_until_next,
        "last_period_start": last_period_start_iso,
        "next_predicted_start": next_cycle_start.isoformat(),
        "ovulation_predicted_date": ovulation_date.isoformat(),
        "fertile_window": {
            "start": fertile_window_start.isoformat(),
            "end": fertile_window_end.isoformat()
        },
        "upcoming_events": [
            {
                "title": "Estimated Ovulation Window",
                "date": ovulation_date.strftime("%B %d, %Y"),
                "category": "Fertility Estimate",
                "description": "Estimated timing based on your logged cycle interval (~14 days before next estimated start)."
            },
            {
                "title": "Scheduled Period" if not has_started_cycle or upcoming_logs else "Estimated Next Period",
                "date": next_cycle_start.strftime("%B %d, %Y"),
                "category": "Cycle Estimate",
                "description": (
                    "Upcoming period start date you recorded."
                    if (not has_started_cycle or upcoming_logs)
                    else "Estimated period arrival counting your logged gap after bleeding ends."
                ),
            }
        ],
        "history": history
    }


def calculate_symptom_analytics(symptom_logs: List[Any]) -> Dict[str, Any]:
    """
    Computes statistical trends, prevalence frequency, and severity scores across tracked symptoms.
    """
    if not symptom_logs:
        return {
            "has_data": False,
            "total_logs": 0,
            "average_severity": 0.0,
            "severity_level": "No Logs Yet",
            "top_symptoms": [],
            "all_symptoms": [],
            "trends": [],
            "severity_distribution": {
                "mild": 0,
                "moderate": 0,
                "severe": 0
            }
        }

    sorted_symptoms = sorted(
        symptom_logs,
        key=lambda l: l.log_date or datetime.date.min,
    )

    # Transform to DataFrame
    data = []
    for log in sorted_symptoms:
        data.append({
            "date": log.log_date.isoformat() if getattr(log, "log_date", None) else "",
            "acne": log.acne_severity or 0,
            "hair_fall": log.hair_fall_severity or 0,
            "hirsutism": log.hirsutism_severity or 0,
            "bloating": log.bloating_severity or 0,
            "fatigue": log.fatigue_severity or 0,
            "mood_swings": log.mood_swings_severity or 0,
            "cramps": log.cramps_severity or 0,
            "headaches": log.headaches_severity or 0
        })

    df = pd.DataFrame(data)
    symptom_cols = ["acne", "hair_fall", "hirsutism", "bloating", "fatigue", "mood_swings", "cramps", "headaches"]
    
    # Calculate overall average severity
    mean_vals = df[symptom_cols].mean()
    overall_avg = float(np.round(mean_vals.mean(), 1))

    # Calculate frequencies & ranked symptoms
    all_symptoms = []
    col_labels = {
        "acne": "Acne",
        "hair_fall": "Hair Fall",
        "hirsutism": "Hirsutism",
        "bloating": "Bloating",
        "fatigue": "Fatigue",
        "mood_swings": "Mood Swings",
        "cramps": "Cramps",
        "headaches": "Headaches"
    }

    for col in symptom_cols:
        val = float(np.round(mean_vals[col], 1))
        prev_pct = int(np.round((df[col] >= 3).mean() * 100))
        all_symptoms.append({"name": col_labels[col], "severity": val, "percentage": prev_pct})

    all_symptoms = sorted(all_symptoms, key=lambda x: x["severity"], reverse=True)
    top_list = all_symptoms[:4]

    # Calculate distribution
    all_scores = df[symptom_cols].values.flatten()
    mild_pct = int(np.round((all_scores < 4).mean() * 100))
    mod_pct = int(np.round(((all_scores >= 4) & (all_scores <= 7)).mean() * 100))
    sev_pct = max(0, 100 - mild_pct - mod_pct)

    severity_label = "Low" if overall_avg < 3.5 else "Moderate" if overall_avg < 6.5 else "High"
    trends = data[-14:]

    return {
        "has_data": True,
        "total_logs": len(sorted_symptoms),
        "average_severity": overall_avg,
        "severity_level": severity_label,
        "top_symptoms": top_list,
        "all_symptoms": all_symptoms,
        "trends": trends,
        "severity_distribution": {
            "mild": mild_pct,
            "moderate": mod_pct,
            "severe": sev_pct
        }
    }


def _safe_pearson(xs: List[float], ys: List[float]) -> Optional[float]:
    """Compute Pearson correlation only when >= 3 points with non-zero variance exist."""
    if len(xs) < 3 or len(ys) < 3 or len(xs) != len(ys):
        return None
    arr_x = np.asarray(xs, dtype=float)
    arr_y = np.asarray(ys, dtype=float)
    if np.std(arr_x) == 0 or np.std(arr_y) == 0:
        return None
    corr = float(np.corrcoef(arr_x, arr_y)[0, 1])
    if np.isnan(corr):
        return None
    return round(corr, 2)


def calculate_lifestyle_correlations(lifestyle_logs: List[Any], symptom_logs: List[Any]) -> Dict[str, Any]:
    """
    Data Science Pearson Correlation Engine:
    Computes lifestyle summaries and discovers relationships between lifestyle factors
    (sleep, stress, hydration, exercise) and hormonal symptom manifestations.
    """
    if not lifestyle_logs and not symptom_logs:
        return {
            "has_data": False,
            "correlations": None,
            "exam_stress_analysis": None,
            "lifestyle_trends": [],
            "wellness_score": 0,
            "active_days_monthly": "0/30",
            "avg_sleep_monthly": 0.0,
            "avg_water": 0.0,
            "avg_stress": 0.0,
            "avg_activity": 0.0,
            "avg_sugar": 0.0,
            "avg_protein": 0.0,
            "avg_calories": 0,
            "paired_days": 0
        }

    sorted_life = sorted(
        lifestyle_logs,
        key=lambda l: l.log_date or datetime.date.min,
    )
    symptom_by_date = {s.log_date: s for s in symptom_logs if getattr(s, "log_date", None)}

    sleep_vals = [float(l.sleep_hours or 0) for l in sorted_life if l.sleep_hours is not None]
    water_vals = [float(l.water_liters or 0) for l in sorted_life if l.water_liters is not None]
    stress_vals = [float(l.stress_level or 0) for l in sorted_life if l.stress_level is not None]
    activity_vals = [float(l.activity_minutes or 0) for l in sorted_life if l.activity_minutes is not None]
    sugar_vals = [float(l.sugar_g or 0) for l in sorted_life if l.sugar_g is not None]
    protein_vals = [float(l.protein_g or 0) for l in sorted_life if l.protein_g is not None]
    calorie_vals = [int(l.calories or 0) for l in sorted_life if l.calories is not None]

    avg_sleep = round(float(np.mean(sleep_vals)), 1) if sleep_vals else 0.0
    avg_water = round(float(np.mean(water_vals)), 1) if water_vals else 0.0
    avg_stress = round(float(np.mean(stress_vals)), 1) if stress_vals else 0.0
    avg_activity = round(float(np.mean(activity_vals)), 1) if activity_vals else 0.0
    avg_sugar = round(float(np.mean(sugar_vals)), 1) if sugar_vals else 0.0
    avg_protein = round(float(np.mean(protein_vals)), 1) if protein_vals else 0.0
    avg_calories = int(round(float(np.mean(calorie_vals)))) if calorie_vals else 0

    # Paired arrays for Pearson correlation when overlapping dates exist
    paired_sleep, paired_fatigue = [], []
    paired_stress, paired_sym_avg = [], []
    paired_water, paired_bloating = [], []
    paired_activity, paired_mood = [], []
    paired_sugar, paired_acne = [], []

    for l in sorted_life:
        s = symptom_by_date.get(l.log_date)
        if not s:
            continue
        paired_sleep.append(float(l.sleep_hours or 0))
        paired_fatigue.append(float(s.fatigue_severity or 0))
        paired_stress.append(float(l.stress_level or 0))
        avg_sym = float(np.mean([
            s.acne_severity or 0,
            s.bloating_severity or 0,
            s.fatigue_severity or 0,
            s.mood_swings_severity or 0,
            s.cramps_severity or 0,
        ]))
        paired_sym_avg.append(avg_sym)
        paired_water.append(float(l.water_liters or 0))
        paired_bloating.append(float(s.bloating_severity or 0))
        paired_activity.append(float(l.activity_minutes or 0))
        paired_mood.append(float(s.mood_swings_severity or 0))
        paired_sugar.append(float(l.sugar_g or 0))
        paired_acne.append(float(s.acne_severity or 0))

    paired_count = len(paired_sleep)
    sleep_corr = _safe_pearson(paired_sleep, paired_fatigue)
    stress_corr = _safe_pearson(paired_stress, paired_sym_avg)
    water_corr = _safe_pearson(paired_water, paired_bloating)
    activity_corr = _safe_pearson(paired_activity, paired_mood)
    sugar_corr = _safe_pearson(paired_sugar, paired_acne)

    def _rel_label(coef: Optional[float]) -> str:
        if coef is None:
            return "Insufficient Data"
        if coef > 0.1:
            return "Positive"
        if coef < -0.1:
            return "Negative"
        return "Neutral"

    correlations = {
        "sleep_vs_fatigue": {
            "coefficient": sleep_corr,
            "sample_size": paired_count,
            "insufficient_data": sleep_corr is None,
            "relationship": _rel_label(sleep_corr),
            "insight": (
                f"Average sleep is {avg_sleep}h across logged days (r = {sleep_corr}). More consistent sleep tends to relate to lower daytime fatigue."
                if sleep_corr is not None
                else f"Average sleep is {avg_sleep}h. Log at least 3 overlapping days of sleep and symptoms to calculate a reliable personal correlation."
            )
        },
        "stress_vs_symptom_severity": {
            "coefficient": stress_corr,
            "sample_size": paired_count,
            "insufficient_data": stress_corr is None,
            "relationship": _rel_label(stress_corr),
            "insight": (
                f"Average stress score is {avg_stress}/10 (r = {stress_corr}). Higher stress days often coincide with elevated symptom scores."
                if stress_corr is not None
                else f"Average stress score is {avg_stress}/10. Log at least 3 paired days to compute stress-symptom correlations."
            )
        },
        "water_vs_bloating": {
            "coefficient": water_corr,
            "sample_size": paired_count,
            "insufficient_data": water_corr is None,
            "relationship": _rel_label(water_corr),
            "insight": (
                f"Average hydration is {avg_water}L/day (r = {water_corr}). Tracking water intake alongside bloating highlights personal hydration patterns."
                if water_corr is not None
                else f"Average hydration is {avg_water}L/day. Log at least 3 overlapping days of water intake and bloating to calculate correlation."
            )
        },
        "exercise_vs_mood": {
            "coefficient": activity_corr,
            "sample_size": paired_count,
            "insufficient_data": activity_corr is None,
            "relationship": _rel_label(activity_corr),
            "insight": (
                f"Average movement is {avg_activity} mins/day (r = {activity_corr}). Consistent activity often corresponds with steadier mood scores."
                if activity_corr is not None
                else f"Average movement is {avg_activity} mins/day. Log at least 3 paired days to evaluate activity-mood trends."
            )
        },
        "sugar_vs_acne": {
            "coefficient": sugar_corr,
            "sample_size": paired_count,
            "insufficient_data": sugar_corr is None,
            "relationship": _rel_label(sugar_corr),
            "insight": (
                f"Average daily sugar logged is {avg_sugar}g (r = {sugar_corr}). Comparing nutrition and skin logs reveals dietary break-out triggers."
                if sugar_corr is not None
                else f"Average daily sugar logged is {avg_sugar}g. Log at least 3 paired days with sugar and symptom severity to compute correlation."
            )
        }
    }

    # Exam Stress Analyzer Module derived from actual logs
    exam_logs = [l for l in sorted_life if getattr(l, "is_exam_period", False)]
    normal_logs = [l for l in sorted_life if not getattr(l, "is_exam_period", False)]
    if exam_logs:
        exam_stress = round(float(np.mean([float(l.stress_level or 0) for l in exam_logs])), 1)
        normal_stress = round(float(np.mean([float(l.stress_level or 0) for l in normal_logs])), 1) if normal_logs else avg_stress
        exam_sleep = float(np.mean([float(l.sleep_hours or 0) for l in exam_logs]))
        normal_sleep = float(np.mean([float(l.sleep_hours or 0) for l in normal_logs])) if normal_logs else avg_sleep
        exam_stress_analysis = {
            "exam_period_detected": True,
            "avg_stress_during_exams": exam_stress,
            "avg_stress_normal": normal_stress,
            "sleep_reduction_hours": round(max(0.0, normal_sleep - exam_sleep), 1),
            "symptom_spike_percentage": int(max(0, round((exam_stress - normal_stress) * 10))),
            "recommendation": "High-stress weeks coincide with elevated stress scores. Brief breathing breaks and consistent sleep wind-down may help recovery."
        }
    else:
        exam_stress_analysis = None

    # Latest 7 logs for trend visualization
    recent_life = sorted_life[-7:]
    lifestyle_trends = [
        {
            "date": l.log_date.isoformat() if getattr(l, "log_date", None) else f"D{idx + 1}",
            "day": l.log_date.strftime("%a") if getattr(l, "log_date", None) else f"D{idx + 1}",
            "water": float(l.water_liters or 0),
            "sleep": float(l.sleep_hours or 0),
            "stress": int(l.stress_level or 0),
            "activity": int(l.activity_minutes or 0),
            "sugar": float(l.sugar_g or 0),
            "protein": float(l.protein_g or 0),
            "calories": int(l.calories or 0),
        }
        for idx, l in enumerate(recent_life)
    ]

    # Wellness score (0-100) calculated from sleep, hydration, stress, and activity
    if sorted_life:
        sleep_pts = min(30.0, (avg_sleep / 8.0) * 30.0)
        water_pts = min(25.0, (avg_water / 2.5) * 25.0)
        stress_pts = max(0.0, (10.0 - avg_stress) / 10.0 * 25.0)
        act_pts = min(20.0, (avg_activity / 45.0) * 20.0)
        wellness_score = int(round(sleep_pts + water_pts + stress_pts + act_pts))
    else:
        wellness_score = 0

    return {
        "has_data": True,
        "correlations": correlations,
        "exam_stress_analysis": exam_stress_analysis,
        "lifestyle_trends": lifestyle_trends,
        "wellness_score": wellness_score,
        "active_days_monthly": f"{min(30, len(sorted_life))}/30",
        "avg_sleep_monthly": avg_sleep,
        "avg_water": avg_water,
        "avg_stress": avg_stress,
        "avg_activity": avg_activity,
        "avg_sugar": avg_sugar,
        "avg_protein": avg_protein,
        "avg_calories": avg_calories,
        "paired_days": paired_count
    }


def calculate_pcos_risk(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Evidence-based statistical risk scoring using Rotterdam Diagnostic Criteria markers:
    1. Menstrual irregularity (Oligomenorrhea / Amenorrhea)
    2. Clinical/Biochemical Hyperandrogenism (Hirsutism, Adult cystic acne)
    3. Metabolic factors (BMI, Insulin resistance)
    4. Genetic predisposition (Family history)
    """
    score = 0.0
    factors = {}

    cycle_len = data.get("avg_cycle_length", 28)
    if cycle_len > 35 or cycle_len < 21:
        score += 32.0
        factors["irregular_cycles"] = {
            "present": True,
            "weight": 32,
            "detail": f"Cycle length of {cycle_len} days indicates irregular ovulatory patterns."
        }
    else:
        factors["irregular_cycles"] = {
            "present": False,
            "weight": 0,
            "detail": f"Cycle length of {cycle_len} days falls within typical 21-35 day window."
        }

    bmi = data.get("bmi", 22.0)
    if bmi >= 30.0:
        score += 15.0
        factors["bmi_factor"] = {"present": True, "weight": 15, "detail": f"BMI of {bmi} (Obese class) correlates with higher metabolic risk."}
    elif bmi >= 25.0:
        score += 10.0
        factors["bmi_factor"] = {"present": True, "weight": 10, "detail": f"BMI of {bmi} (Overweight range) can contribute to insulin sensitivity changes."}
    else:
        factors["bmi_factor"] = {"present": False, "weight": 0, "detail": f"BMI of {bmi} is within normal reference range."}

    if data.get("excessive_hair_growth", False):
        score += 20.0
        factors["hirsutism"] = {"present": True, "weight": 20, "detail": "Excess facial or body hair is a hallmark clinical marker for elevated androgens."}
    else:
        factors["hirsutism"] = {"present": False, "weight": 0, "detail": "No significant excess hair growth reported."}

    if data.get("family_history", False):
        score += 15.0
        factors["family_history"] = {"present": True, "weight": 15, "detail": "First-degree relative (mother or sister) with PCOS increases susceptibility by up to 50%."}
    else:
        factors["family_history"] = {"present": False, "weight": 0, "detail": "No reported family history."}

    if data.get("adult_acne", False):
        score += 12.0
        factors["adult_acne"] = {"present": True, "weight": 12, "detail": "Persistent adult jawline or cystic acne is frequently androgen-mediated."}
    else:
        factors["adult_acne"] = {"present": False, "weight": 0, "detail": "No persistent adult cystic acne."}

    if data.get("insulin_resistance", False):
        score += 18.0
        factors["insulin_resistance"] = {"present": True, "weight": 18, "detail": "Insulin resistance markers can elevate ovarian androgen output."}
    else:
        factors["insulin_resistance"] = {"present": False, "weight": 0, "detail": "No insulin resistance signs reported."}

    rotterdam_flags = data.get("rotterdam_flags") or {}
    polycystic_us = bool(rotterdam_flags.get("polycystic_ultrasound", data.get("polycystic_ultrasound", False)))
    if polycystic_us:
        score += 22.0
        factors["polycystic_ultrasound"] = {"present": True, "weight": 22, "detail": "Reported polycystic ovarian morphology noted on ultrasound."}

    crit1 = bool(rotterdam_flags.get("irregular_cycles", cycle_len > 35 or cycle_len < 21))
    crit2 = bool(rotterdam_flags.get("hirsutism_or_acne", data.get("excessive_hair_growth", False) or data.get("adult_acne", False)))
    crit3 = polycystic_us
    criteria_count = int(crit1) + int(crit2) + int(crit3)
    rotterdam_met = criteria_count >= 2

    if crit1 and crit2 and crit3:
        phenotype = "Pattern A: Irregular Cycles + Androgenic Signs + Ultrasound Findings"
    elif crit1 and crit2:
        phenotype = "Pattern B: Irregular Cycles + Androgenic Signs"
    elif crit2 and crit3:
        phenotype = "Pattern C: Androgenic Signs + Ultrasound Findings"
    elif crit1 and crit3:
        phenotype = "Pattern D: Irregular Cycles + Ultrasound Findings"
    elif criteria_count == 1:
        phenotype = "Sub-threshold (1 of 3 primary signs reported)"
    else:
        phenotype = "No primary Rotterdam markers reported"

    # Normalize score to 100
    normalized_score = min(100.0, float(np.round(score, 1)))

    if normalized_score < 30.0:
        category = "Low Risk"
        summary = "Your responses indicate fewer self-reported markers associated with PCOS. Continue tracking cycles and habits, and maintain routine healthcare check-ups."
    elif normalized_score < 60.0:
        category = "Moderate Risk"
        summary = "Your responses show moderate self-reported indicators. Consider tracking symptoms consistently and discussing these patterns with a gynecologist or endocrinologist."
    else:
        category = "Elevated Risk"
        summary = "You reported multiple markers commonly reviewed in PCOS evaluations. Consider exporting your summary report and speaking with a qualified clinician for formal evaluation and testing."

    recommendations = [
        "Discuss fasting insulin, hormone panel (testosterone, LH/FSH), and thyroid (TSH) testing with a doctor." if rotterdam_met else "Keep tracking cycle intervals and symptom severity for baseline trend visibility.",
        "Support blood sugar steadiness with regular meals combining fiber, protein, and healthy fats.",
        "Share a printed summary report at your next clinical appointment."
    ]

    factors["phenotype"] = phenotype
    factors["rotterdam_met"] = rotterdam_met
    factors["criteria_count"] = criteria_count
    factors["recommendations"] = recommendations
    factors["sub_risks"] = {
        "insulin_resistance": "Elevated" if data.get("insulin_resistance", False) else "Lower",
        "metabolic_syndrome": "Elevated" if bmi >= 30.0 else ("Moderate" if bmi >= 25.0 else "Lower"),
        "rotterdam_criteria": f"{criteria_count} of 3 reported"
    }

    return {
        "risk_score": normalized_score,
        "risk_category": category,
        "factor_breakdown": factors,
        "educational_summary": summary,
        "disclaimer": "Informational assessment only. This summary is based on self-reported markers for educational and tracking purposes and is not a medical diagnosis. Consult a qualified clinician for clinical diagnosis."
    }


def get_curated_recommendations() -> List[Dict[str, Any]]:
    """
    Curated clinical & lifestyle recommendations for PCOS management.
    """
    return [
        {
            "id": "rec_spearmint",
            "title": "Spearmint Tea for Hormonal Balance",
            "category": "Diet",
            "tag": "New",
            "impact": "Medium",
            "effort": "5 mins",
            "description": "Drinking two cups of organic spearmint tea daily may help reduce free androgen levels, aiding in managing mild hirsutism and facial breakouts.",
            "scientific_basis": "Clinical studies indicate spearmint exhibits anti-androgenic properties in women with PCOS.",
            "icon": "tea"
        },
        {
            "id": "rec_inositol",
            "title": "Inositol Supplementation Basics",
            "category": "Health",
            "tag": "Popular",
            "impact": "High",
            "effort": "2 mins",
            "description": "Myo-inositol + D-chiro inositol (40:1 ratio) is widely recognized in clinical research for improving insulin sensitivity and supporting regular ovulation.",
            "scientific_basis": "Meta-analyses demonstrate significant improvements in ovulatory frequency and metabolic markers.",
            "icon": "pill"
        },
        {
            "id": "rec_yoga",
            "title": "Restorative Yoga for Cortisol Control",
            "category": "Lifestyle",
            "tag": "Recommended",
            "impact": "High",
            "effort": "20 mins",
            "description": "Lower your stress-induced symptoms with a 20-minute gentle yoga sequence designed to soothe the nervous system and decrease cortisol spikes.",
            "scientific_basis": "Parasympathetic nervous system activation lowers systemic inflammation.",
            "icon": "meditation"
        },
        {
            "id": "rec_seed_cycling",
            "title": "Seed Cycling for Cycle Regularity",
            "category": "Diet",
            "tag": "Trending",
            "impact": "Medium",
            "effort": "10 mins",
            "description": "Integrating pumpkin, flax, sesame, and sunflower seeds according to your follicular and luteal phases supplies key lignans and zinc.",
            "scientific_basis": "Flaxseeds contain lignans that modulate estrogen metabolism.",
            "icon": "seed"
        },
        {
            "id": "rec_sleep",
            "title": "Standardized Sleep Routine",
            "category": "Lifestyle",
            "tag": "Core",
            "impact": "High",
            "effort": "Ongoing",
            "description": "Maintaining a strict circadian rhythm helps stabilize endocrine functions, improves insulin response, and curbs next-day sugar cravings.",
            "scientific_basis": "Sleep deprivation increases fasting ghrelin and insulin resistance.",
            "icon": "moon"
        },
        {
            "id": "rec_vit_d",
            "title": "Vitamin D & Bone Density",
            "category": "Health",
            "tag": "Essential",
            "impact": "Low",
            "effort": "5 mins",
            "description": "Check your Vitamin D levels regularly. Adequate levels are crucial for calcium absorption, follicular development, and immune modulation.",
            "scientific_basis": "Vitamin D receptors exist in ovarian tissue and influence anti-Müllerian hormone (AMH) signaling.",
            "icon": "sun"
        }
    ]
