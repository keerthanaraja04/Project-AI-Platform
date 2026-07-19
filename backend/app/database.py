import bcrypt
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from app.models import Base, User

DATABASE_URL = "sqlite:///./project_ai.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db():
    """Create all tables if they don't exist and ensure a default admin."""
    Base.metadata.create_all(bind=engine)
    
    # Create default admin if not exists
    db = SessionLocal()
    try:
        admin_email = "admin@aiplatform.com"
        admin = db.query(User).filter(User.email == admin_email).first()
        if not admin:
            # Hash password "admin123"
            salt = bcrypt.gensalt()
            hashed = bcrypt.hashpw("admin123".encode("utf-8"), salt).decode("utf-8")
            
            new_admin = User(
                email=admin_email,
                name="System Admin",
                hashed_password=hashed,
                role="admin",
                is_email_verified=True,
                is_phone_verified=True
            )
            db.add(new_admin)
            db.commit()
            print(f"Default admin created: {admin_email}")

        # Create default staff if not exists
        staff_email = "staff@aiplatform.com"
        staff = db.query(User).filter(User.email == staff_email).first()
        if not staff:
            salt = bcrypt.gensalt()
            hashed = bcrypt.hashpw("staff123".encode("utf-8"), salt).decode("utf-8")
            new_staff = User(
                email=staff_email,
                name="Customer Care Staff",
                hashed_password=hashed,
                role="staff",
                is_email_verified=True,
                is_phone_verified=True
            )
            db.add(new_staff)
            db.commit()
            print(f"Default staff created: {staff_email}")
    finally:
        db.close()


def get_db() -> Session:
    """FastAPI dependency: yields a DB session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
