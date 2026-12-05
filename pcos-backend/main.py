import datetime
import os
import traceback
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, status, Header, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError
from typing import List, Optional

from database import engine, get_db, Base, ensure_database_schema, check_database_connection
from models import User, CycleLog, SymptomLog, LifestyleLog, RiskAssessment, DoctorReport, ContactMessage
from schemas import (
    UserCreate, UserLogin, UserProfileUpdate, UserOut, Token,
    CycleLogCreate, CycleLogOut,
    SymptomLogCreate, SymptomLogOut,
    LifestyleLogCreate, LifestyleLogOut,
    RiskAssessmentInput, RiskAssessmentOut,
    ReportCreate, ContactCreate
)
from seed_data import seed_database
from auth_service import (
    get_password_hash, verify_password, needs_rehash, create_access_token, decode_access_token
)
from analytics_engine import (
    calculate_cycle_analytics,
    calculate_symptom_analytics,
    calculate_lifestyle_correlations,
    calculate_pcos_risk,
    get_curated_recommendations
)

# Create / verify tables on startup (non-fatal so /health diagnostics remain reachable)
try:
    ensure_database_schema()
    print("[OK] Database tables verified and created successfully.")
except Exception as e:
    print("\n" + "="*70)
    print("[!] DATABASE CONNECTION NOTICE:")
    print(f"Could not connect to database or create tables: {e}")
    print("If using PostgreSQL:")
    print(" 1. Verify DATABASE_URL uses the Supabase Session Pooler host (not db.<ref>.supabase.co).")
    print(" 2. Remove any [brackets] around the password and strip ?pgbouncer=true.")
    print(" 3. URL-encode special characters in the password (e.g. @ -> %40).")
    print("="*70 + "\n")

@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        ensure_database_schema()
        seed_database()
    except Exception as exc:
        print(f"[!] Startup initialization deferred: {exc}")
    print("[OK] Backend ready for incoming requests & user registrations.")
    yield


app = FastAPI(
    title="Women's Health Intelligence Platform - PCOS Companion API",
    description="Backend API supporting PCOS Cycle Tracking, Symptom Analytics, Rotterdam Risk Scoring, and Lifestyle Correlation Engine",
    version="1.0.0",
    lifespan=lifespan,
)

# ---- CORS ----
# The app uses Bearer-token auth (no cookies), so allowing any origin is safe and
# works for the Vercel production URL, preview deployments and localhost.
# To restrict, set CORS_ORIGINS on Render to a comma-separated list, e.g.
#   CORS_ORIGINS=https://femora-pcos-women-health-companion.vercel.app,http://localhost:5173
_cors_env = os.getenv("CORS_ORIGINS", "").strip()
CORS_ORIGINS = [o.strip().rstrip("/") for o in _cors_env.split(",") if o.strip()] or ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=None if CORS_ORIGINS == ["*"] else r"https://.*\.vercel\.app",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=600,
)


def _cors_headers_for_request(request: Request) -> dict:
    origin = request.headers.get("origin", "")
    if not origin:
        return {}
    if CORS_ORIGINS == ["*"]:
        return {"Access-Control-Allow-Origin": "*", "Vary": "Origin"}
    clean_origin = origin.rstrip("/")
    if clean_origin in CORS_ORIGINS or (clean_origin.startswith("https://") and clean_origin.endswith(".vercel.app")):
        return {"Access-Control-Allow-Origin": origin, "Vary": "Origin"}
    return {}


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    traceback.print_exc()
    headers = _cors_headers_for_request(request)
    return JSONResponse(
        status_code=503,
        content={"detail": "Database service temporarily unavailable. Please verify database configuration and try again."},
        headers=headers,
    )


# Unhandled exceptions are raised outside CORSMiddleware, so the browser would see a
# 500 *without* CORS headers and report it as a "CORS error". Catch them here and
# attach the headers so the real error message reaches the frontend.
@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    traceback.print_exc()
    headers = _cors_headers_for_request(request)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Please try again."},
        headers=headers,
    )


# Startup initialized cleanly via FastAPI lifespan above


@app.get("/")
@app.head("/")
def root():
    return {
        "platform": "Women's Health Intelligence Platform (PCOS Companion)",
        "status": "Online & Operational",
        "version": "1.0.0",
        "docs": "/docs",
        "project": "5th Semester Software Group Project"
    }


@app.get("/health")
@app.head("/health")
def health():
    ok, err = check_database_connection()
    if not ok:
        print(f"[!] /health DB check failed: {err}")
        return JSONResponse(
            status_code=503,
            content={"status": "error", "database": "disconnected"},
        )
    try:
        ensure_database_schema()
    except Exception as exc:
        print(f"[!] /health schema sync failed: {exc}")
        return JSONResponse(
            status_code=503,
            content={"status": "error", "database": "schema_error"},
        )
    return {"status": "ok", "database": "connected"}

# Helper dependency to extract current user from Authorization header
def get_current_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    parts = authorization.split(None, 1)
    token = parts[1].strip() if len(parts) == 2 else ""
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.email == payload["sub"]).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session invalid or account not found. Please log in again.")
    return user


# ==========================================
# AUTHENTICATION ENDPOINTS
# ==========================================

@app.post("/api/auth/register", response_model=Token)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    clean_email = user_data.email.strip().lower()
    existing = db.query(User).filter(User.email == clean_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists. Please log in instead."
        )

    new_user = User(
        full_name=user_data.full_name.strip()[:100],
        email=clean_email[:120],
        password_hash=get_password_hash(user_data.password),
        phone_number=(user_data.phone_number or "")[:30],
        bio=user_data.bio or "",
        age=user_data.age if user_data.age is not None else 24,
        height_cm=user_data.height_cm if user_data.height_cm is not None else 165.0,
        weight_kg=user_data.weight_kg if user_data.weight_kg is not None else 60.0,
        pcos_diagnosed=user_data.pcos_diagnosed if user_data.pcos_diagnosed is not None else False,
        diagnosis_year=user_data.diagnosis_year,
        medical_history=user_data.medical_history or "",
        target_sleep_hours=user_data.target_sleep_hours if user_data.target_sleep_hours is not None else 8.0,
        target_water_liters=user_data.target_water_liters if user_data.target_water_liters is not None else 2.5,
    )
    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists. Please log in instead."
        )

    token = create_access_token(data={"sub": new_user.email})
    return {"access_token": token, "token_type": "bearer", "user": new_user}


@app.post("/api/auth/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    clean_email = login_data.email.strip().lower()
    user = db.query(User).filter(User.email == clean_email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No account found with this email. Please verify your email or sign up first."
        )
    if not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect password. Please try again."
        )

    # Upgrade legacy salted SHA-256 hashes transparently on successful login
    if needs_rehash(user.password_hash):
        user.password_hash = get_password_hash(login_data.password)
        db.commit()
        db.refresh(user)

    token = create_access_token(data={"sub": user.email})
    return {"access_token": token, "token_type": "bearer", "user": user}


@app.post("/api/auth/demo", response_model=Token)
def demo_login(db: Session = Depends(get_db)):
    demo_email = "krishna@example.com"
    user = db.query(User).filter(User.email == demo_email).first()
    if not user:
        seed_database()
        user = db.query(User).filter(User.email == demo_email).first()
    if not user:
        raise HTTPException(status_code=500, detail="Demo account could not be initialized.")
    token = create_access_token(data={"sub": user.email})
    return {"access_token": token, "token_type": "bearer", "user": user}


@app.get("/api/auth/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


# ==========================================
# USER PROFILE ENDPOINTS
# ==========================================

@app.get("/api/user/profile", response_model=UserOut)
def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@app.put("/api/user/profile", response_model=UserOut)
def update_profile(profile_data: UserProfileUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    update_dict = profile_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if key == "diagnosis_year":
            setattr(current_user, key, value)
        elif value is not None:
            setattr(current_user, key, value)
    if update_dict.get("pcos_diagnosed") is False and "diagnosis_year" not in update_dict:
        current_user.diagnosis_year = None
    db.commit()
    db.refresh(current_user)
    return current_user


# ==========================================
# CYCLE TRACKER ENDPOINTS
# ==========================================

@app.get("/api/cycle/logs", response_model=List[CycleLogOut])
def get_cycle_logs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    logs = db.query(CycleLog).filter(CycleLog.user_id == current_user.id).order_by(CycleLog.start_date.desc()).all()
    return logs


@app.post("/api/cycle/logs", response_model=CycleLogOut)
def add_cycle_log(log_data: CycleLogCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    duration = log_data.period_duration or 5
    computed_end = log_data.end_date or (log_data.start_date + datetime.timedelta(days=max(0, duration - 1)))
    if computed_end < log_data.start_date:
        raise HTTPException(status_code=400, detail="End date cannot be earlier than start date.")
    cycle = CycleLog(
        user_id=current_user.id,
        start_date=log_data.start_date,
        end_date=computed_end,
        cycle_length=log_data.cycle_length or 28,
        period_duration=duration,
        flow_intensity=log_data.flow_intensity or "Medium",
        cervical_mucus=log_data.cervical_mucus or "Dry / None",
        notes=log_data.notes or ""
    )
    db.add(cycle)
    db.commit()
    db.refresh(cycle)
    return cycle


@app.put("/api/cycle/logs/{log_id}", response_model=CycleLogOut)
def update_cycle_log(log_id: int, log_data: CycleLogCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cycle = db.query(CycleLog).filter(CycleLog.id == log_id, CycleLog.user_id == current_user.id).first()
    if not cycle:
        raise HTTPException(status_code=404, detail="Cycle log not found")
    duration = log_data.period_duration or 5
    computed_end = log_data.end_date or (log_data.start_date + datetime.timedelta(days=max(0, duration - 1)))
    if computed_end < log_data.start_date:
        raise HTTPException(status_code=400, detail="End date cannot be earlier than start date.")
    
    cycle.start_date = log_data.start_date
    cycle.end_date = computed_end
    cycle.cycle_length = log_data.cycle_length or 28
    cycle.period_duration = duration
    cycle.flow_intensity = log_data.flow_intensity or "Medium"
    cycle.cervical_mucus = log_data.cervical_mucus or "Dry / None"
    cycle.notes = log_data.notes or ""
    
    db.commit()
    db.refresh(cycle)
    return cycle


@app.delete("/api/cycle/logs/all")
def clear_all_cycle_logs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(CycleLog).filter(CycleLog.user_id == current_user.id).delete()
    db.commit()
    return {"message": "All cycle logs cleared successfully"}


@app.delete("/api/cycle/logs/{log_id}")
def delete_cycle_log(log_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cycle = db.query(CycleLog).filter(CycleLog.id == log_id, CycleLog.user_id == current_user.id).first()
    if cycle:
        db.delete(cycle)
        db.commit()
    return {"message": "Cycle log deleted successfully"}


@app.get("/api/cycle/analytics")
def get_cycle_analytics(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    logs = db.query(CycleLog).filter(CycleLog.user_id == current_user.id).all()
    return calculate_cycle_analytics(logs, current_user.created_at)


# ==========================================
# SYMPTOM TRACKER ENDPOINTS
# ==========================================

@app.get("/api/symptoms/logs", response_model=List[SymptomLogOut])
def get_symptom_logs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    logs = db.query(SymptomLog).filter(SymptomLog.user_id == current_user.id).order_by(SymptomLog.log_date.desc()).all()
    return logs


@app.post("/api/symptoms/logs", response_model=SymptomLogOut)
def add_symptom_log(log_data: SymptomLogCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_date = log_data.log_date or datetime.date.today()
    payload = log_data.model_dump(exclude_unset=True)
    if "hair_loss_severity" in payload:
        loss_val = payload.pop("hair_loss_severity")
        if "hair_fall_severity" not in payload and loss_val is not None:
            payload["hair_fall_severity"] = loss_val

    existing = db.query(SymptomLog).filter(SymptomLog.user_id == current_user.id, SymptomLog.log_date == log_date).first()
    if existing:
        for k, v in payload.items():
            if k != "log_date" and v is not None:
                setattr(existing, k, v)
        db.commit()
        db.refresh(existing)
        return existing

    hair_fall = (
        log_data.hair_fall_severity
        if log_data.hair_fall_severity
        else (log_data.hair_loss_severity or 0)
    )
    slog = SymptomLog(
        user_id=current_user.id,
        log_date=log_date,
        acne_severity=log_data.acne_severity or 0,
        hair_fall_severity=hair_fall,
        hirsutism_severity=log_data.hirsutism_severity or 0,
        bloating_severity=log_data.bloating_severity or 0,
        fatigue_severity=log_data.fatigue_severity or 0,
        mood_swings_severity=log_data.mood_swings_severity or 0,
        cramps_severity=log_data.cramps_severity or 0,
        headaches_severity=log_data.headaches_severity or 0,
        daily_notes=log_data.daily_notes or ""
    )
    db.add(slog)
    db.commit()
    db.refresh(slog)
    return slog


@app.delete("/api/symptoms/logs/{log_id}")
def delete_symptom_log(log_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    slog = db.query(SymptomLog).filter(SymptomLog.id == log_id, SymptomLog.user_id == current_user.id).first()
    if not slog:
        raise HTTPException(status_code=404, detail="Symptom log not found")
    db.delete(slog)
    db.commit()
    return {"message": "Symptom log deleted successfully"}


@app.get("/api/symptoms/analytics")
def get_symptom_analytics(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    logs = db.query(SymptomLog).filter(SymptomLog.user_id == current_user.id).all()
    return calculate_symptom_analytics(logs)


# ==========================================
# LIFESTYLE TRACKER ENDPOINTS
# ==========================================

@app.get("/api/lifestyle/logs", response_model=List[LifestyleLogOut])
def get_lifestyle_logs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    logs = db.query(LifestyleLog).filter(LifestyleLog.user_id == current_user.id).order_by(LifestyleLog.log_date.desc()).all()
    return logs


@app.post("/api/lifestyle/logs", response_model=LifestyleLogOut)
def add_lifestyle_log(log_data: LifestyleLogCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_date = log_data.log_date or datetime.date.today()
    payload = log_data.model_dump(exclude_unset=True)
    if "exercise_minutes" in payload:
        mins = payload.pop("exercise_minutes")
        if "activity_minutes" not in payload and mins is not None:
            payload["activity_minutes"] = mins
    if "exercise_type" in payload:
        etype = payload.pop("exercise_type")
        if "activity_type" not in payload and etype is not None:
            payload["activity_type"] = etype

    existing = db.query(LifestyleLog).filter(LifestyleLog.user_id == current_user.id, LifestyleLog.log_date == log_date).first()
    if existing:
        for k, v in payload.items():
            if k != "log_date" and v is not None:
                setattr(existing, k, v)
        db.commit()
        db.refresh(existing)
        return existing

    act_minutes = log_data.exercise_minutes if log_data.exercise_minutes is not None else (log_data.activity_minutes if log_data.activity_minutes is not None else 45)
    act_type = log_data.exercise_type or log_data.activity_type or "Morning Yoga"

    llog = LifestyleLog(
        user_id=current_user.id,
        log_date=log_date,
        water_liters=log_data.water_liters if log_data.water_liters is not None else 1.8,
        sleep_hours=log_data.sleep_hours if log_data.sleep_hours is not None else 7.5,
        sleep_quality=log_data.sleep_quality or "Good",
        stress_level=log_data.stress_level if log_data.stress_level is not None else 4,
        activity_minutes=act_minutes,
        activity_type=act_type[:50],
        activity_intensity=(log_data.activity_intensity or "Low")[:20],
        steps_count=log_data.steps_count if log_data.steps_count is not None else 0,
        diet_type=(log_data.diet_type or "Balanced")[:50],
        calories=log_data.calories if log_data.calories is not None else 1850,
        protein_g=log_data.protein_g if log_data.protein_g is not None else 85.0,
        sugar_g=log_data.sugar_g if log_data.sugar_g is not None else 24.0,
        is_exam_period=log_data.is_exam_period or False,
        habits_completed=log_data.habits_completed or [],
        supplements=log_data.supplements or []
    )
    db.add(llog)
    db.commit()
    db.refresh(llog)
    return llog


@app.delete("/api/lifestyle/logs/{log_id}")
def delete_lifestyle_log(log_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    llog = db.query(LifestyleLog).filter(LifestyleLog.id == log_id, LifestyleLog.user_id == current_user.id).first()
    if not llog:
        raise HTTPException(status_code=404, detail="Lifestyle log not found")
    db.delete(llog)
    db.commit()
    return {"message": "Lifestyle log deleted successfully"}


@app.get("/api/lifestyle/summary")
def get_lifestyle_summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    l_logs = db.query(LifestyleLog).filter(LifestyleLog.user_id == current_user.id).all()
    s_logs = db.query(SymptomLog).filter(SymptomLog.user_id == current_user.id).all()
    return calculate_lifestyle_correlations(l_logs, s_logs)


# ==========================================
# RISK ASSESSMENT ENDPOINTS
# ==========================================

def _normalize_risk_input(input_data: RiskAssessmentInput, current_user: User) -> dict:
    """Normalize either clinical API inputs or Rotterdam checklist flags into risk scorer format."""
    user_bmi = 23.5
    if current_user.weight_kg and current_user.height_cm:
        user_bmi = round(current_user.weight_kg / ((current_user.height_cm / 100.0) ** 2), 1)

    has_rotterdam_flags = any(
        val is not None
        for val in (
            input_data.irregular_cycles,
            input_data.hirsutism_or_acne,
            input_data.polycystic_ultrasound,
            input_data.insulin_resistance_symptoms,
            input_data.family_history_pcos,
        )
    )
    if has_rotterdam_flags:
        return {
            "avg_cycle_length": 42 if input_data.irregular_cycles else (input_data.avg_cycle_length or 28),
            "bmi": 28.0 if input_data.bmi_elevated else user_bmi,
            "excessive_hair_growth": bool(input_data.hirsutism_or_acne),
            "family_history": bool(input_data.family_history_pcos),
            "adult_acne": bool(input_data.hirsutism_or_acne),
            "insulin_resistance": bool(input_data.insulin_resistance_symptoms),
            "polycystic_ultrasound": bool(input_data.polycystic_ultrasound),
            "rotterdam_flags": {
                "irregular_cycles": bool(input_data.irregular_cycles),
                "hirsutism_or_acne": bool(input_data.hirsutism_or_acne),
                "polycystic_ultrasound": bool(input_data.polycystic_ultrasound),
                "insulin_resistance_symptoms": bool(input_data.insulin_resistance_symptoms),
                "family_history_pcos": bool(input_data.family_history_pcos),
            },
        }
    return {
        "avg_cycle_length": input_data.avg_cycle_length or 28,
        "bmi": input_data.bmi or user_bmi,
        "excessive_hair_growth": bool(input_data.excessive_hair_growth),
        "family_history": bool(input_data.family_history),
        "adult_acne": bool(input_data.adult_acne),
        "insulin_resistance": bool(input_data.insulin_resistance),
    }


@app.post("/api/risk-assessment/calculate", response_model=RiskAssessmentOut)
@app.post("/api/risk/assess", response_model=RiskAssessmentOut)
def calculate_risk(input_data: RiskAssessmentInput, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    normalized = _normalize_risk_input(input_data, current_user)
    result = calculate_pcos_risk(normalized)
    factor_breakdown = dict(result["factor_breakdown"])
    if "rotterdam_flags" in normalized:
        factor_breakdown["rotterdam_flags"] = normalized["rotterdam_flags"]

    assessment = RiskAssessment(
        user_id=current_user.id,
        assessment_date=datetime.date.today(),
        avg_cycle_length=normalized["avg_cycle_length"],
        bmi=normalized["bmi"],
        excessive_hair_growth=normalized["excessive_hair_growth"],
        family_history=normalized["family_history"],
        adult_acne=normalized["adult_acne"],
        insulin_resistance=normalized["insulin_resistance"],
        risk_score=result["risk_score"],
        risk_category=result["risk_category"],
        factor_breakdown=factor_breakdown,
        educational_summary=result["educational_summary"]
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return assessment


@app.get("/api/risk-assessment/latest", response_model=RiskAssessmentOut)
def get_latest_risk(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    latest = (
        db.query(RiskAssessment)
        .filter(RiskAssessment.user_id == current_user.id)
        .order_by(RiskAssessment.assessment_date.desc(), RiskAssessment.id.desc())
        .first()
    )
    if not latest:
        # Generate default baseline
        baseline_input = {
            "avg_cycle_length": 31,
            "bmi": 23.5,
            "excessive_hair_growth": False,
            "family_history": False,
            "adult_acne": True,
            "insulin_resistance": True
        }
        res = calculate_pcos_risk(baseline_input)
        return {
            "assessment_date": datetime.date.today(),
            "avg_cycle_length": 31,
            "bmi": 23.5,
            "excessive_hair_growth": False,
            "family_history": False,
            "adult_acne": True,
            "insulin_resistance": True,
            "risk_score": res["risk_score"],
            "risk_category": res["risk_category"],
            "factor_breakdown": res["factor_breakdown"],
            "educational_summary": res["educational_summary"]
        }
    return latest


@app.get("/api/risk-assessment/history", response_model=List[RiskAssessmentOut])
def get_risk_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    records = (
        db.query(RiskAssessment)
        .filter(RiskAssessment.user_id == current_user.id)
        .order_by(RiskAssessment.assessment_date.desc(), RiskAssessment.id.desc())
        .all()
    )
    return records


# ==========================================
# HOLISTIC HEALTH ANALYTICS DASHBOARD
# ==========================================

@app.get("/api/analytics/dashboard")
def get_dashboard_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    c_logs = db.query(CycleLog).filter(CycleLog.user_id == current_user.id).order_by(CycleLog.start_date.desc()).all()
    s_logs = db.query(SymptomLog).filter(SymptomLog.user_id == current_user.id).order_by(SymptomLog.log_date.desc(), SymptomLog.id.desc()).all()
    l_logs = db.query(LifestyleLog).filter(LifestyleLog.user_id == current_user.id).order_by(LifestyleLog.log_date.desc(), LifestyleLog.id.desc()).all()
    latest_risk_row = (
        db.query(RiskAssessment)
        .filter(RiskAssessment.user_id == current_user.id)
        .order_by(RiskAssessment.assessment_date.desc(), RiskAssessment.id.desc())
        .first()
    )

    cycle_data = calculate_cycle_analytics(c_logs, current_user.created_at)
    symptom_data = calculate_symptom_analytics(s_logs)
    lifestyle_data = calculate_lifestyle_correlations(l_logs, s_logs)

    latest_symptom = None
    if s_logs:
        s = s_logs[0]
        latest_symptom = {
            "id": s.id,
            "log_date": s.log_date.isoformat() if s.log_date else None,
            "acne_severity": s.acne_severity or 0,
            "hair_fall_severity": s.hair_fall_severity or 0,
            "hirsutism_severity": s.hirsutism_severity or 0,
            "bloating_severity": s.bloating_severity or 0,
            "fatigue_severity": s.fatigue_severity or 0,
            "mood_swings_severity": s.mood_swings_severity or 0,
            "cramps_severity": s.cramps_severity or 0,
            "headaches_severity": s.headaches_severity or 0,
            "daily_notes": s.daily_notes or "",
        }

    today_lifestyle = None
    if l_logs:
        l = l_logs[0]
        today_lifestyle = {
            "id": l.id,
            "log_date": l.log_date.isoformat() if l.log_date else None,
            "sleep_hours": l.sleep_hours,
            "sleep_quality": l.sleep_quality,
            "water_liters": l.water_liters,
            "stress_level": l.stress_level,
            "stress_score": l.stress_level,
            "steps_count": l.steps_count or 0,
            "steps": l.steps_count or 0,
            "activity_minutes": l.activity_minutes or 0,
            "activity_type": l.activity_type or "",
            "diet_type": l.diet_type or "Balanced",
        }

    latest_risk = None
    if latest_risk_row:
        breakdown = latest_risk_row.factor_breakdown or {}
        latest_risk = {
            "id": latest_risk_row.id,
            "assessment_date": latest_risk_row.assessment_date.isoformat() if latest_risk_row.assessment_date else None,
            "risk_score": latest_risk_row.risk_score,
            "risk_category": latest_risk_row.risk_category,
            "phenotype": breakdown.get("phenotype"),
            "criteria_count": breakdown.get("criteria_count"),
            "rotterdam_met": breakdown.get("rotterdam_met"),
            "educational_summary": latest_risk_row.educational_summary,
        }

    return {
        "user": {
            "name": current_user.full_name,
            "email": current_user.email,
            "pcos_diagnosed": current_user.pcos_diagnosed
        },
        "counts": {
            "cycles": len(c_logs),
            "symptoms": len(s_logs),
            "lifestyle": len(l_logs),
            "has_risk": latest_risk_row is not None,
        },
        "cycle": cycle_data,
        "symptoms": symptom_data,
        "latest_symptom": latest_symptom,
        "lifestyle": lifestyle_data,
        "today_lifestyle": today_lifestyle,
        "latest_risk": latest_risk,
        "todays_focus": [
            {
                "title": "Include Dietary Fiber",
                "time": "Morning",
                "desc": "Support steady glucose with greens, legumes, or chia seeds.",
                "icon": "leaf"
            },
            {
                "title": "Breathing Reset",
                "time": "Midday",
                "desc": "10 minutes of slow breathing or stretching between tasks.",
                "icon": "clock"
            },
            {
                "title": "Evening Wind-Down",
                "time": "Evening",
                "desc": "Limit late caffeine to support restful sleep.",
                "icon": "coffee"
            }
        ],
        "health_tip": {
            "title": "Spearmint Tea & Androgen Balance",
            "body": "Small clinical trials have explored spearmint tea twice daily for mild anti-androgenic support alongside standard care."
        }
    }


# ==========================================
# RECOMMENDATIONS & AI HEALTH COACH
# ==========================================

@app.get("/api/recommendations")
def get_recommendations():
    return get_curated_recommendations()


# ==========================================
# DOCTOR REPORTS
# ==========================================

@app.get("/api/reports")
def get_doctor_reports(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    reports = db.query(DoctorReport).filter(DoctorReport.user_id == current_user.id).order_by(DoctorReport.created_at.desc()).all()
    return reports


@app.post("/api/reports/generate")
def generate_report(
    report_req: Optional[ReportCreate] = None,
    title: Optional[str] = None,
    report_type: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    c_logs = db.query(CycleLog).filter(CycleLog.user_id == current_user.id).all()
    s_logs = db.query(SymptomLog).filter(SymptomLog.user_id == current_user.id).all()
    l_logs = db.query(LifestyleLog).filter(LifestyleLog.user_id == current_user.id).all()
    latest_risk = (
        db.query(RiskAssessment)
        .filter(RiskAssessment.user_id == current_user.id)
        .order_by(RiskAssessment.assessment_date.desc(), RiskAssessment.id.desc())
        .first()
    )

    cycle_summary = calculate_cycle_analytics(c_logs, current_user.created_at)
    symptom_summary = calculate_symptom_analytics(s_logs)
    lifestyle_summary = calculate_lifestyle_correlations(l_logs, s_logs)

    resolved_title = (title or (report_req.title if report_req else None) or "Health Consultation Summary").strip()
    resolved_type = (report_type or (report_req.report_type if report_req else None) or "Consultation Summary").strip()

    bmi = None
    if current_user.weight_kg and current_user.height_cm:
        bmi = round(current_user.weight_kg / ((current_user.height_cm / 100.0) ** 2), 1)

    new_report = DoctorReport(
        user_id=current_user.id,
        title=f"{resolved_title} - {datetime.date.today().strftime('%d %b %Y')}",
        report_type=resolved_type,
        file_size_kb=max(64, (len(c_logs) + len(s_logs) + len(l_logs)) * 12 + 120),
        status="Ready",
        shared_with_doctor=False,
        summary_data={
            "patient": current_user.full_name,
            "generated_date": datetime.date.today().isoformat(),
            "bmi": bmi,
            "cycles_logged": len(c_logs),
            "avg_cycle_length": cycle_summary.get("avg_cycle_length") if cycle_summary.get("has_data") else None,
            "symptom_logs_count": len(s_logs),
            "symptom_severity_avg": symptom_summary.get("average_severity", 0.0),
            "avg_sleep_hours": lifestyle_summary.get("avg_sleep_monthly") if lifestyle_summary.get("has_data") else None,
            "avg_water_liters": lifestyle_summary.get("avg_water") if lifestyle_summary.get("has_data") else None,
            "risk_score": latest_risk.risk_score if latest_risk else None,
            "risk_category": latest_risk.risk_category if latest_risk else None,
        }
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    return new_report


@app.delete("/api/reports/{report_id}")
def delete_report(report_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    report = db.query(DoctorReport).filter(DoctorReport.id == report_id, DoctorReport.user_id == current_user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    db.delete(report)
    db.commit()
    return {"message": "Report deleted successfully"}


# ==========================================
# CONTACT US
# ==========================================

@app.post("/api/contact")
def submit_contact(msg: ContactCreate, db: Session = Depends(get_db)):
    contact = ContactMessage(
        name=msg.name,
        email=msg.email,
        subject=msg.subject,
        message=msg.message
    )
    db.add(contact)
    db.commit()
    return {"status": "success", "message": "Thank you for reaching out! Our health team will get back to you within 24 hours."}

if __name__ == "__main__":
    # pyrefly: ignore[missing-import]
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))

