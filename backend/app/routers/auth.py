"""
Authentication Router — email/password registration and login.
JWT token-based auth, no Google OAuth.
"""

import os
import bcrypt
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import jwt, JWTError

from app.database import get_db
from app.models import User
from app.services.notification_service import send_verification_otp, verify_otp as service_verify_otp, send_password_reset_otp

router = APIRouter(prefix="/auth", tags=["auth"])

# ─── Security Config ──────────────────────────────────────────────────────────
JWT_SECRET = os.environ.get("JWT_SECRET", "ai_platform_secret_key_2026")
ADMIN_REGISTRATION_SECRET = os.environ.get("ADMIN_REGISTRATION_SECRET", "ai_admin_2026")
STAFF_REGISTRATION_SECRET = os.environ.get("STAFF_REGISTRATION_SECRET", "ai_staff_2026")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24 * 365  # 1 year for development/demo convenience

bearer_scheme = HTTPBearer(auto_error=False)


# ─── Helpers ──────────────────────────────────────────────────────────────────
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_token(user_id: int, email: str, role: str) -> str:
    payload = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "exp": datetime.utcnow() + timedelta(hours=JWT_EXPIRY_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials:
        raise HTTPException(status_code=401, detail="Authentication required")
    payload = decode_token(credentials.credentials)
    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def require_engineer(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "engineer":
        raise HTTPException(status_code=403, detail="Engineer access required")
    return current_user

def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ─── Endpoints ────────────────────────────────────────────────────────────────
@router.post("/register", status_code=201)
def register(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email", "").strip().lower()
    phone = payload.get("phone", "").strip()
    password = payload.get("password", "")
    name = payload.get("name", "").strip()
    role = payload.get("role", "customer")
    admin_secret = payload.get("admin_secret")
    staff_secret = payload.get("staff_secret")

    # If admin_secret is provided and correct, grant admin role
    if admin_secret and admin_secret == ADMIN_REGISTRATION_SECRET:
        role = "admin"
    elif role == "admin": # Prevent unauthorized admin creation
        raise HTTPException(403, "Invalid secret for admin registration")
    
    # If staff_secret is provided and correct, grant staff role
    if staff_secret and staff_secret == STAFF_REGISTRATION_SECRET:
        role = "staff"
    elif role == "staff": # Prevent unauthorized staff creation
        raise HTTPException(403, "Invalid secret for staff registration")

    if not email or not password or not name:
        raise HTTPException(400, "email, password, and name are required")
    if role == "customer" and not phone:
        raise HTTPException(400, "Phone number is required for customers")
    if role not in ("customer", "engineer", "admin", "staff"):
        raise HTTPException(400, "role must be 'customer', 'engineer', 'admin', or 'staff'")
    if len(password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(400, "Email already registered")

    if phone:
        existing_phone = db.query(User).filter(User.phone_number == phone).first()
        if existing_phone:
            raise HTTPException(400, "Phone number already registered")

    user = User(
        email=email,
        phone_number=phone if phone else None,
        name=name,
        hashed_password=hash_password(password),
        role=role,
        is_email_verified=(role != "customer"), # Only customers need verification for now
        is_phone_verified=(role != "customer"),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # For customers, send OTP immediately
    if role == "customer":
        send_verification_otp(db, user.id, email=user.email, phone=user.phone_number)

    token = create_token(user.id, user.email, user.role)
    return {
        "token": token,
        "user": {
            "id": user.id, 
            "email": user.email, 
            "phone": user.phone_number,
            "name": user.name, 
            "role": user.role,
            "is_email_verified": user.is_email_verified,
            "is_phone_verified": user.is_phone_verified
        },
    }

@router.post("/verify-otp")
def verify_user_otp(payload: dict, db: Session = Depends(get_db)):
    user_id = payload.get("user_id")
    otp_type = payload.get("otp_type") # "email" or "phone"
    code = payload.get("code")

    if not user_id or not otp_type or not code:
        raise HTTPException(400, "user_id, otp_type, and code are required")

    success = service_verify_otp(db, user_id, otp_type, code)
    if not success:
        raise HTTPException(400, "Invalid or expired OTP")

    user = db.query(User).filter(User.id == user_id).first()
    return {
        "status": "verified",
        "is_email_verified": user.is_email_verified,
        "is_phone_verified": user.is_phone_verified
    }

@router.post("/resend-otp")
def resend_otp(payload: dict, db: Session = Depends(get_db)):
    user_id = payload.get("user_id")
    otp_type = payload.get("otp_type")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")

    if otp_type == "email":
        send_verification_otp(db, user.id, email=user.email)
    elif otp_type == "phone":
        send_verification_otp(db, user.id, phone=user.phone_number)
    else:
        raise HTTPException(400, "Invalid otp_type")

    return {"status": "sent"}


@router.post("/login")
def login(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email", "").strip().lower()
    password = payload.get("password", "")

    user = db.query(User).filter(User.email == email).first()
    if not user or not user.hashed_password or not verify_password(password, user.hashed_password):
        raise HTTPException(401, "Invalid email or password")

    token = create_token(user.id, user.email, user.role)
    return {
        "token": token,
        "user": {"id": user.id, "email": user.email, "name": user.name, "role": user.role},
    }


@router.post("/login-engineer")
def login_engineer(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email", "").strip().lower()
    password = payload.get("password", "")

    user = db.query(User).filter(User.email == email).first()
    if not user or not user.hashed_password or not verify_password(password, user.hashed_password):
        raise HTTPException(401, "Invalid email or password")
    if user.role != "engineer":
        raise HTTPException(403, "Engineer account required")

    token = create_token(user.id, user.email, user.role)
    return {
        "token": token,
        "user": {"id": user.id, "email": user.email, "name": user.name, "role": user.role},
    }


@router.post("/login-customer")
def login_customer(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email", "").strip().lower()
    password = payload.get("password", "")

    user = db.query(User).filter(User.email == email).first()
    if not user or not user.hashed_password or not verify_password(password, user.hashed_password):
        raise HTTPException(401, "Invalid email or password")
    if user.role != "customer":
        raise HTTPException(403, "Customer account required")

    token = create_token(user.id, user.email, user.role)
    return {
        "token": token,
        "user": {"id": user.id, "email": user.email, "name": user.name, "role": user.role},
    }

@router.post("/login-admin")
def login_admin(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email", "").strip().lower()
    password = payload.get("password", "")

    user = db.query(User).filter(User.email == email).first()
    if not user or not user.hashed_password or not verify_password(password, user.hashed_password):
        raise HTTPException(401, "Invalid email or password")
    if user.role not in ("admin", "staff"):
        raise HTTPException(403, "Admin or Staff account required")

    token = create_token(user.id, user.email, user.role)
    return {
        "token": token,
        "user": {"id": user.id, "email": user.email, "name": user.name, "role": user.role},
    }

@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "role": current_user.role,
        "created_at": current_user.created_at.isoformat() if current_user.created_at else None,
    }

@router.post("/forgot-password")
def forgot_password(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email", "").strip().lower()
    if not email:
        raise HTTPException(400, "Email is required")
    
    user = db.query(User).filter(User.email == email).first()
    if not user:
        # For security, don't reveal if email exists or not
        return {"status": "sent", "message": "If this email is registered, you will receive an OTP."}
    
    send_password_reset_otp(db, user.id, user.email)
    return {"status": "sent", "message": "If this email is registered, you will receive an OTP.", "user_id": user.id}

@router.post("/reset-password")
def reset_password(payload: dict, db: Session = Depends(get_db)):
    user_id = payload.get("user_id")
    code = payload.get("code")
    new_password = payload.get("new_password")

    if not user_id or not code or not new_password:
        raise HTTPException(400, "user_id, code, and new_password are required")
    
    if len(new_password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")

    # Verify OTP
    success = service_verify_otp(db, user_id, "password_reset", code)
    if not success:
        raise HTTPException(400, "Invalid or expired reset code")

    # Update password
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    
    user.hashed_password = hash_password(new_password)
    db.commit()
    
    return {"status": "success", "message": "Password has been reset successfully."}
