from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, List, Dict, Any
from datetime import date, datetime


def _validate_basic_email(v: str) -> str:
    cleaned = (v or "").strip().lower()
    if "@" not in cleaned or "." not in cleaned.split("@", 1)[-1]:
        raise ValueError("Please enter a valid email address.")
    if len(cleaned) > 120:
        raise ValueError("Email address must be 120 characters or fewer.")
    return cleaned


class UserBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., min_length=3, max_length=120)

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, v: str) -> str:
        cleaned = (v or "").strip()
        if not cleaned:
            raise ValueError("Full name cannot be empty.")
        return cleaned[:100]

    @field_validator("email")
    @classmethod
    def clean_email(cls, v: str) -> str:
        return _validate_basic_email(v)


class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=128)
    phone_number: Optional[str] = Field(default="", max_length=30)
    bio: Optional[str] = ""
    age: Optional[int] = Field(default=24, ge=10, le=120)
    height_cm: Optional[float] = Field(default=165.0, ge=50.0, le=260.0)
    weight_kg: Optional[float] = Field(default=60.0, ge=20.0, le=350.0)
    pcos_diagnosed: Optional[bool] = False
    diagnosis_year: Optional[int] = Field(default=None, ge=1950, le=2100)
    medical_history: Optional[str] = ""
    target_sleep_hours: Optional[float] = Field(default=8.0, ge=0.0, le=24.0)
    target_water_liters: Optional[float] = Field(default=2.5, ge=0.0, le=15.0)


class UserLogin(BaseModel):
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def clean_login_email(cls, v: str) -> str:
        return _validate_basic_email(v)


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    phone_number: Optional[str] = Field(default=None, max_length=30)
    bio: Optional[str] = None
    age: Optional[int] = Field(default=None, ge=10, le=120)
    height_cm: Optional[float] = Field(default=None, ge=50.0, le=260.0)
    weight_kg: Optional[float] = Field(default=None, ge=20.0, le=350.0)
    pcos_diagnosed: Optional[bool] = None
    diagnosis_year: Optional[int] = Field(default=None, ge=1950, le=2100)
    medical_history: Optional[str] = None
    target_sleep_hours: Optional[float] = Field(default=None, ge=0.0, le=24.0)
    target_water_liters: Optional[float] = Field(default=None, ge=0.0, le=15.0)
    timezone: Optional[str] = Field(default=None, max_length=50)
    language: Optional[str] = Field(default=None, max_length=50)

    @field_validator("full_name")
    @classmethod
    def clean_profile_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Full name cannot be empty.")
        return cleaned[:100]


class UserOut(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    phone_number: Optional[str] = ""
    bio: Optional[str] = ""
    age: int
    height_cm: float
    weight_kg: float
    pcos_diagnosed: bool
    diagnosis_year: Optional[int] = None
    medical_history: Optional[str] = ""
    target_sleep_hours: float
    target_water_liters: float
    timezone: str
    language: str
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


# Cycle Schemas
class CycleLogCreate(BaseModel):
    start_date: date
    end_date: Optional[date] = None
    cycle_length: Optional[int] = Field(default=28, ge=15, le=180)
    period_duration: Optional[int] = Field(default=5, ge=1, le=30)
    flow_intensity: Optional[str] = Field(default="Medium", max_length=20)
    cervical_mucus: Optional[str] = Field(default="Dry / None", max_length=50)
    notes: Optional[str] = ""


class CycleLogOut(CycleLogCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    is_predicted: bool
    created_at: datetime


# Symptom Schemas
class SymptomLogCreate(BaseModel):
    log_date: Optional[date] = None
    acne_severity: Optional[int] = Field(default=0, ge=0, le=10)
    hair_fall_severity: Optional[int] = Field(default=0, ge=0, le=10)
    hair_loss_severity: Optional[int] = Field(default=None, ge=0, le=10)
    hirsutism_severity: Optional[int] = Field(default=0, ge=0, le=10)
    bloating_severity: Optional[int] = Field(default=0, ge=0, le=10)
    fatigue_severity: Optional[int] = Field(default=0, ge=0, le=10)
    mood_swings_severity: Optional[int] = Field(default=0, ge=0, le=10)
    cramps_severity: Optional[int] = Field(default=0, ge=0, le=10)
    headaches_severity: Optional[int] = Field(default=0, ge=0, le=10)
    daily_notes: Optional[str] = ""


class SymptomLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    log_date: Optional[date] = None
    acne_severity: Optional[int] = 0
    hair_fall_severity: Optional[int] = 0
    hirsutism_severity: Optional[int] = 0
    bloating_severity: Optional[int] = 0
    fatigue_severity: Optional[int] = 0
    mood_swings_severity: Optional[int] = 0
    cramps_severity: Optional[int] = 0
    headaches_severity: Optional[int] = 0
    daily_notes: Optional[str] = ""
    created_at: datetime


# Lifestyle Schemas
class LifestyleLogCreate(BaseModel):
    log_date: Optional[date] = None
    water_liters: Optional[float] = Field(default=1.8, ge=0.0, le=20.0)
    sleep_hours: Optional[float] = Field(default=7.5, ge=0.0, le=24.0)
    sleep_quality: Optional[str] = Field(default="Good", max_length=30)
    stress_level: Optional[int] = Field(default=4, ge=0, le=10)
    activity_minutes: Optional[int] = Field(default=45, ge=0, le=600)
    activity_type: Optional[str] = Field(default="Morning Yoga", max_length=50)
    activity_intensity: Optional[str] = Field(default="Low", max_length=20)
    exercise_minutes: Optional[int] = Field(default=None, ge=0, le=600)
    exercise_type: Optional[str] = Field(default=None, max_length=50)
    steps_count: Optional[int] = Field(default=0, ge=0, le=200000)
    diet_type: Optional[str] = Field(default="Balanced", max_length=50)
    calories: Optional[int] = Field(default=1850, ge=0, le=10000)
    protein_g: Optional[float] = Field(default=85.0, ge=0.0, le=1000.0)
    sugar_g: Optional[float] = Field(default=24.0, ge=0.0, le=1000.0)
    is_exam_period: Optional[bool] = False
    habits_completed: Optional[List[str]] = []
    supplements: Optional[List[str]] = []


class LifestyleLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    log_date: Optional[date] = None
    water_liters: Optional[float] = 1.8
    sleep_hours: Optional[float] = 7.5
    sleep_quality: Optional[str] = "Good"
    stress_level: Optional[int] = 4
    activity_minutes: Optional[int] = 45
    activity_type: Optional[str] = "Morning Yoga"
    activity_intensity: Optional[str] = "Low"
    steps_count: Optional[int] = 0
    diet_type: Optional[str] = "Balanced"
    calories: Optional[int] = 1850
    protein_g: Optional[float] = 85.0
    sugar_g: Optional[float] = 24.0
    is_exam_period: Optional[bool] = False
    habits_completed: Optional[List[str]] = []
    supplements: Optional[List[str]] = []
    created_at: datetime


# Risk Assessment Schemas
class RiskAssessmentInput(BaseModel):
    avg_cycle_length: Optional[int] = Field(default=28, ge=15, le=180)
    bmi: Optional[float] = Field(default=22.0, ge=10.0, le=80.0)
    excessive_hair_growth: Optional[bool] = False
    family_history: Optional[bool] = False
    adult_acne: Optional[bool] = False
    insulin_resistance: Optional[bool] = False
    # Frontend Rotterdam criteria fields
    irregular_cycles: Optional[bool] = None
    hirsutism_or_acne: Optional[bool] = None
    polycystic_ultrasound: Optional[bool] = None
    insulin_resistance_symptoms: Optional[bool] = None
    bmi_elevated: Optional[bool] = None
    family_history_pcos: Optional[bool] = None


class RiskAssessmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int] = None
    assessment_date: date
    avg_cycle_length: int
    bmi: float
    excessive_hair_growth: bool
    family_history: bool
    adult_acne: bool
    insulin_resistance: bool
    risk_score: float
    risk_category: str
    factor_breakdown: Dict[str, Any]
    educational_summary: str
    created_at: Optional[datetime] = None


# Doctor Report Create Schema
class ReportCreate(BaseModel):
    title: Optional[str] = Field(default="Health Consultation Summary", max_length=150)
    report_type: Optional[str] = Field(default="Consultation Summary", max_length=50)


# Contact Schema
class ContactCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., min_length=3, max_length=120)
    subject: str = Field(..., min_length=1, max_length=150)
    message: str = Field(..., min_length=1, max_length=5000)

    @field_validator("email")
    @classmethod
    def clean_contact_email(cls, v: str) -> str:
        return _validate_basic_email(v)
