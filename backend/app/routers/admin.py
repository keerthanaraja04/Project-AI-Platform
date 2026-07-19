"""
Admin Router — Company owner dashboard stats, growth prediction, project overview.
"""

from datetime import datetime
from collections import defaultdict
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Project, Sprint, User, Payment, ProjectAssignment
from app.routers.auth import require_admin
from app.utils.notifications import create_notification

router = APIRouter(prefix="/admin", tags=["admin"])

# Domain-specific profit margins (higher for complex domains)
DOMAIN_MARGINS = {
    "FinTech": 0.35,
    "Healthcare": 0.32,
    "Cybersecurity": 0.38,
    "IoT & Smart Systems": 0.30,
    "Gaming": 0.28,
    "E-commerce": 0.25,
    "SaaS": 0.27,
    "Food Platform": 0.22,
    "Logistics": 0.26,
    "Real Estate": 0.24,
    "Social Media": 0.25,
    "Education": 0.20,
    "Travel & Hospitality": 0.24,
    "HR & Workforce": 0.23,
}
DEFAULT_MARGIN = 0.25


@router.get("/stats")
def stats(db: Session = Depends(get_db), admin=Depends(require_admin)):
    """Comprehensive admin stats for dashboard."""
    projects = db.query(Project).all()
    sprints = db.query(Sprint).all()
    users = db.query(User).all()

    completed = [p for p in projects if p.status == "COMPLETED"]
    
    # Fallback to demo mode if no projects exist OR if there are no completed projects.
    # We need at least 1 completed project to show real revenue/profit.
    # Note: Growth predictions (trend lines) will still be limited with only 1 project.
    is_demo = len(projects) == 0 or len(completed) < 1
    
    if is_demo:
        return _get_demo_stats(users, projects)

    total_projects = len(projects)
    in_progress = [p for p in projects if p.status == "IN_PROGRESS"]
    approved = [p for p in projects if p.status == "APPROVED"]
    pending_payment = [p for p in projects if p.status == "PENDING_PAYMENT"]
    drafts = [p for p in projects if p.status == "DRAFT"]

    # Revenue & profit
    revenue_total = sum(float(p.estimated_budget or 0) for p in completed)
    revenue_by_domain = defaultdict(float)
    project_count_by_domain = defaultdict(int)
    profit_by_domain = defaultdict(float)

    for p in projects:
        d = p.domain or "Unknown"
        project_count_by_domain[d] += 1
        if p.status == "COMPLETED":
            budget = float(p.estimated_budget or 0)
            revenue_by_domain[d] += budget
            margin = DOMAIN_MARGINS.get(d, DEFAULT_MARGIN)
            profit_by_domain[d] += budget * margin

    profit_total = sum(profit_by_domain.values())

    # In-progress pipeline value
    pipeline_value = sum(float(p.estimated_budget or 0) for p in in_progress + approved)

    # Average budget per project
    avg_budget = revenue_total / len(completed) if completed else 0

    # Monthly revenue trend (group completed projects by month)
    monthly_revenue = defaultdict(float)
    for p in completed:
        if p.created_at:
            month_key = p.created_at.strftime("%Y-%m")
            monthly_revenue[month_key] += float(p.estimated_budget or 0)

    # Sort by month
    sorted_months = sorted(monthly_revenue.keys())
    monthly_trend = [{"month": m, "revenue": round(monthly_revenue[m], 2)} for m in sorted_months]

    # AI Growth Prediction (simple linear regression on monthly data)
    growth_prediction = _predict_growth(monthly_trend)

    # Top revenue domains ranked
    top_domains = sorted(
        [{"domain": d, "revenue": round(v, 2), "profit": round(profit_by_domain.get(d, 0), 2),
          "projects": project_count_by_domain.get(d, 0),
          "margin_pct": round(DOMAIN_MARGINS.get(d, DEFAULT_MARGIN) * 100, 1)}
         for d, v in revenue_by_domain.items()],
        key=lambda x: x["revenue"], reverse=True
    )

    # Sprint health
    total_sprints = len(sprints)
    completed_sprints = sum(1 for s in sprints if s.status == "completed")
    high_risk_sprints = sum(1 for s in sprints if s.risk_severity == "HIGH")

    # User stats
    total_users = len(users)
    customer_count = sum(1 for u in users if u.role == "customer")
    engineer_count = sum(1 for u in users if u.role == "engineer")

    # Payment stats
    payments = db.query(Payment).all()
    completed_payments = [p for p in payments if p.status == "COMPLETED"]
    total_collected = sum(float(p.amount or 0) for p in completed_payments)
    pending_payments = [p for p in payments if p.status == "PENDING"]
    total_pending_amount = sum(float(p.amount or 0) for p in pending_payments)

    return {
        "is_demo": False,
        "total_projects": total_projects,
        "completed_projects": len(completed),
        "in_progress_projects": len(in_progress) + len(approved),
        "pending_payment_projects": len(pending_payment),
        "draft_projects": len(drafts),
        "revenue_total_lakhs": round(revenue_total, 2),
        "profit_total_lakhs": round(profit_total, 2),
        "pipeline_value_lakhs": round(pipeline_value, 2),
        "avg_budget_lakhs": round(avg_budget, 2),
        "revenue_by_domain": {d: round(v, 2) for d, v in revenue_by_domain.items()},
        "profit_by_domain": {d: round(v, 2) for d, v in profit_by_domain.items()},
        "project_count_by_domain": dict(project_count_by_domain),
        "top_domains": top_domains,
        "monthly_trend": monthly_trend,
        "growth_prediction": growth_prediction,
        "sprint_health": {
            "total": total_sprints,
            "completed": completed_sprints,
            "high_risk": high_risk_sprints,
            "completion_rate": round(completed_sprints / total_sprints * 100, 1) if total_sprints else 0,
        },
        "user_stats": {
            "total": total_users,
            "customers": customer_count,
            "engineers": engineer_count,
        },
        "payment_stats": {
            "total_collected_lakhs": round(total_collected, 2),
            "pending_amount_lakhs": round(total_pending_amount, 2),
            "completed_payments": len(completed_payments),
            "pending_payments": len(pending_payments),
        },
    }

def _get_demo_stats(users, real_projects=[]):
    """Provides simulated data for dashboard visualization when DB is empty or has insufficient completed data."""
    import random
    from datetime import datetime, timedelta
    
    # 6 months of trend data
    months = []
    base_rev = 12.5
    for i in range(6):
        d = datetime.now() - timedelta(days=(5-i)*30)
        # Linear growth with some randomness
        months.append({
            "month": d.strftime("%Y-%m"), 
            "revenue": round(base_rev + (i * 3.5) + random.uniform(-1.5, 1.5), 2)
        })
        
    top_domains = [
        {"domain": "FinTech", "revenue": 65.5, "profit": 22.9, "projects": 5, "margin_pct": 35.0},
        {"domain": "Healthcare", "revenue": 48.0, "profit": 15.3, "projects": 4, "margin_pct": 32.0},
        {"domain": "SaaS", "revenue": 42.4, "profit": 11.4, "projects": 6, "margin_pct": 27.0},
        {"domain": "Cybersecurity", "revenue": 38.2, "profit": 14.5, "projects": 3, "margin_pct": 38.0},
        {"domain": "E-commerce", "revenue": 24.2, "profit": 6.0, "projects": 3, "margin_pct": 25.0},
        {"domain": "Logistics", "revenue": 18.5, "profit": 4.8, "projects": 2, "margin_pct": 26.0},
    ]
    
    growth = _predict_growth(months)
    
    # Mix real counts if they exist
    real_count = len(real_projects)
    total_projects = max(23, real_count)
    
    customer_count = sum(1 for u in users if u.role == "customer")
    engineer_count = sum(1 for u in users if u.role == "engineer")

    return {
        "is_demo": True,
        "total_projects": total_projects,
        "completed_projects": 14,
        "in_progress_projects": 6,
        "pending_payment_projects": 3,
        "draft_projects": 0,
        "revenue_total_lakhs": 236.8,
        "profit_total_lakhs": 74.9,
        "pipeline_value_lakhs": 85.0,
        "avg_budget_lakhs": 16.9,
        "revenue_by_domain": {d["domain"]: d["revenue"] for d in top_domains},
        "profit_by_domain": {d["domain"]: d["profit"] for d in top_domains},
        "project_count_by_domain": {d["domain"]: d["projects"] for d in top_domains},
        "top_domains": top_domains,
        "monthly_trend": months,
        "growth_prediction": growth,
        "sprint_health": {"total": 84, "completed": 72, "high_risk": 3, "completion_rate": 85.7},
        "user_stats": {"total": max(15, len(users) + 12), "customers": max(10, customer_count + 8), "engineers": max(5, engineer_count + 4)},
        "payment_stats": {"total_collected_lakhs": 220.5, "pending_amount_lakhs": 25.6, "completed_payments": 22, "pending_payments": 4},
    }



@router.get("/engineers")
def get_engineers(db: Session = Depends(get_db), admin=Depends(require_admin)):
    """Fetch all available engineers."""
    engineers = db.query(User).filter(User.role == "engineer").all()
    return {
        "engineers": [
            {"id": e.id, "name": e.name, "email": e.email}
            for e in engineers
        ]
    }

@router.post("/assign")
def assign_engineer(payload: dict, db: Session = Depends(get_db), admin=Depends(require_admin)):
    """Assign an engineer to a project."""
    pid = payload.get("project_id")
    eid = payload.get("engineer_id")
    
    if not pid or not eid:
        raise HTTPException(400, "project_id and engineer_id required")
        
    # Check if exists
    existing = db.query(ProjectAssignment).filter(ProjectAssignment.project_id == pid, ProjectAssignment.engineer_id == eid).first()
    if existing:
        return {"status": "already_assigned"}
        
    assignment = ProjectAssignment(project_id=pid, engineer_id=eid)
    db.add(assignment)
    
    # Notify engineer
    project = db.query(Project).filter(Project.project_id == pid).first()
    if project:
        create_notification(
            db, 
            eid, 
            "📂 New Project Assigned", 
            f"You have been assigned to lead the {project.domain} project (ID {project.project_id}).",
            "project-tab"
        )
        
    db.commit()
    return {"status": "ok"}


@router.get("/projects")
def admin_projects(
    q: str = "",
    status: str | None = None,
    offset: int = 0,
    limit: int = 15,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    """List all projects with optional filtering and engineer names."""
    from sqlalchemy import or_

    query = db.query(Project)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(or_(Project.project_title.ilike(like), Project.domain.ilike(like)))
    if status:
        query = query.filter(Project.status == status)
        
    total = query.count()
    rows = query.order_by(Project.created_at.desc()).offset(max(0, offset)).limit(min(limit, 100)).all()
    
    # Fetch assignments
    pids = [r.project_id for r in rows]
    assignments = db.query(ProjectAssignment, User.name).join(User, ProjectAssignment.engineer_id == User.id).filter(ProjectAssignment.project_id.in_(pids)).all()
    assign_map = {a.ProjectAssignment.project_id: a.name for a in assignments}
    
    return {
        "total": total,
        "items": [
            {
                "project_id": r.project_id,
                "title": r.project_title,
                "domain": r.domain,
                "status": r.status,
                "budget": float(r.estimated_budget or 0),
                "duration_weeks": r.estimated_duration_weeks,
                "created_at": r.created_at.isoformat() if r.created_at else None,
                "assigned_engineer": assign_map.get(r.project_id)
            }
            for r in rows
        ]
    }


def _predict_growth(monthly_trend: list[dict]) -> dict:
    """Simple linear regression growth prediction on monthly revenue data."""
    if len(monthly_trend) < 2:
        return {
            "predicted_next_quarter_lakhs": 0,
            "growth_rate_pct": 0,
            "trend": "insufficient_data",
            "confidence": "low",
            "message": "Need at least 2 months of data for prediction",
        }

    # Use last 6 months max
    recent = monthly_trend[-6:]
    n = len(recent)
    revenues = [m["revenue"] for m in recent]

    # Linear regression: y = mx + b
    x_mean = (n - 1) / 2
    y_mean = sum(revenues) / n
    numerator = sum((i - x_mean) * (revenues[i] - y_mean) for i in range(n))
    denominator = sum((i - x_mean) ** 2 for i in range(n))

    if denominator == 0:
        slope = 0
    else:
        slope = numerator / denominator
    intercept = y_mean - slope * x_mean

    # Predict next 3 months
    predictions = [max(0, slope * (n + i) + intercept) for i in range(3)]
    predicted_quarter = round(sum(predictions), 2)

    # Growth rate (last month vs first month)
    if revenues[0] > 0:
        total_growth = (revenues[-1] - revenues[0]) / revenues[0] * 100
    else:
        total_growth = 100 if revenues[-1] > 0 else 0

    monthly_growth = total_growth / max(n - 1, 1)

    # Trend classification
    if slope > 0.5:
        trend = "strong_growth"
    elif slope > 0:
        trend = "moderate_growth"
    elif slope > -0.5:
        trend = "stable"
    else:
        trend = "declining"

    confidence = "high" if n >= 5 else "medium" if n >= 3 else "low"

    # Best performing domain prediction hint
    return {
        "predicted_next_quarter_lakhs": predicted_quarter,
        "monthly_growth_rate_pct": round(monthly_growth, 1),
        "total_growth_pct": round(total_growth, 1),
        "trend": trend,
        "confidence": confidence,
        "slope_per_month_lakhs": round(slope, 2),
        "predictions_next_3_months": [round(p, 2) for p in predictions],
        "message": f"Based on {n}-month trend: {trend.replace('_', ' ')} at ₹{round(slope, 2)}L/month",
    }
