from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, project, sprint, admin, payment, comment, notification, staff
from app.database import init_db

app = FastAPI(title="Project AI Platform API")

# Initialize database and default admin
init_db()

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(project.router)
app.include_router(sprint.router)
app.include_router(admin.router)
app.include_router(payment.router)
app.include_router(comment.router)
app.include_router(notification.router)
app.include_router(staff.router)


@app.get("/")
def root():
    return {"status": "Backend running"}
