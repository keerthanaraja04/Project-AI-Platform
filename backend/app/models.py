from sqlalchemy import Column, Integer, String, Float, Enum, Text, ForeignKey, Boolean, DateTime
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    email = Column(String(200), unique=True, nullable=False)
    phone_number = Column(String(20), unique=True, nullable=True)
    name = Column(String(200), nullable=False)
    hashed_password = Column(String(300), nullable=True)  # null for future OAuth
    role = Column(Enum("customer", "engineer", "admin", "staff"), default="customer", nullable=False)
    avatar_url = Column(String(500), nullable=True)
    is_email_verified = Column(Boolean, default=False)
    is_phone_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class UserOTP(Base):
    __tablename__ = "user_otps"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    otp_type = Column(Enum("email", "phone", "password_reset"), nullable=False)
    otp_code = Column(String(10), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    is_used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class ProjectAssignment(Base):
    __tablename__ = "project_assignments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.project_id"), nullable=False)
    engineer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_at = Column(DateTime, default=datetime.utcnow)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    link = Column(String(500), nullable=True)  # URL or tab name
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Project(Base):
    __tablename__ = "projects"

    project_id = Column(Integer, primary_key=True, autoincrement=True)
    project_title = Column(String(200))
    project_description = Column(Text)
    domain = Column(String(100))
    estimated_budget = Column(Float)
    estimated_duration_weeks = Column(Integer)
    status = Column(Enum("DRAFT", "PENDING_PAYMENT", "APPROVED", "IN_PROGRESS", "COMPLETED"), default="DRAFT")
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.project_id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="INR")
    status = Column(Enum("PENDING", "COMPLETED", "FAILED"), default="PENDING")
    payment_method = Column(String(50), nullable=True)   # upi, card, netbanking
    transaction_id = Column(String(100), nullable=True)
    order_id = Column(String(100), unique=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)


class Sprint(Base):
    __tablename__ = "sprints"

    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, nullable=False)
    sprint_num = Column(Integer, nullable=False)
    goal = Column(String(300))
    start_week = Column(Integer)
    end_week = Column(Integer)
    modules = Column(Text)          # JSON string list
    status = Column(Enum("pending", "in_progress", "completed"), default="pending")
    risk_severity = Column(Enum("LOW", "MEDIUM", "HIGH"), nullable=True)
    risk_notes = Column(Text, nullable=True)           # JSON string
    engineer_notes = Column(Text, nullable=True)       # JSON string
    recommendations = Column(Text, nullable=True)      # JSON string
    risk_summary = Column(Text, nullable=True)
    completion_rate = Column(Float, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.project_id"), nullable=False)
    customer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    package_name = Column(String(200), nullable=True)
    status = Column(Enum("NEW", "CONTACTED", "RESOLVED", "CONVERTED", "CLOSED"), default="NEW")
    staff_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class CustomerQuery(Base):
    __tablename__ = "customer_queries"

    id = Column(Integer, primary_key=True, autoincrement=True)
    customer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.project_id"), nullable=True)
    subject = Column(String(200), nullable=False)
    message = Column(Text, nullable=True) # Added to prevent IntegrityError if SQLAlchemy tries to insert into this col
    status = Column(Enum("OPEN", "PENDING", "RESOLVED", "CLOSED"), default="OPEN")
    priority = Column(Enum("LOW", "MEDIUM", "HIGH", "URGENT"), default="MEDIUM")
    staff_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class QueryMessage(Base):
    __tablename__ = "query_messages"

    id = Column(Integer, primary_key=True, autoincrement=True)
    query_id = Column(Integer, ForeignKey("customer_queries.id"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    sender_role = Column(String(50), nullable=False) # "customer" or "staff"
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class SprintComment(Base):
    __tablename__ = "sprint_comments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    sprint_id = Column(Integer, ForeignKey("sprints.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
