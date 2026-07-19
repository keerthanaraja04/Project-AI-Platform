"""
Sprint Management Router
Engineers update sprint status; customers can read sprint progress.
Sprint completion triggers AI risk reassessment automatically.
"""

import json
import time
import requests
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Sprint, User, Project
from app.routers.auth import get_current_user, require_engineer
from app.utils.notifications import create_notification
from app.services.notification_service import notify_alert

router = APIRouter(prefix="/sprints", tags=["sprints"])

AI_SERVICE = "http://ai-service:9000"


def _call_ai_reassess(payload: dict) -> Optional[dict]:
    """Call the AI service sprint reassessment endpoint."""
    try:
        r = requests.post(f"{AI_SERVICE}/reassess-sprint", json=payload, timeout=45)
        if r.status_code == 200:
            return r.json()
    except Exception:
        pass
    return None


# ─── Init Sprints (called after project analysis) ────────────────────────────
@router.post("/init")
def init_sprints(payload: dict, db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_user)):
    """
    Initialize sprint records for a project from the roadmap data.
    Payload: { project_id, sprints: [{sprint, goal, start_week, end_week, modules}] }
    """
    project_id = payload.get("project_id")
    sprints_data = payload.get("sprints", [])

    if not project_id:
        raise HTTPException(400, "project_id required")

    # Delete existing sprints for this project (re-init)
    db.query(Sprint).filter(Sprint.project_id == project_id).delete()

    created = []
    for s in sprints_data:
        sprint = Sprint(
            project_id=project_id,
            sprint_num=s.get("sprint", 0),
            goal=s.get("goal", ""),
            start_week=s.get("start_week", 0),
            end_week=s.get("end_week", 0),
            modules=json.dumps(s.get("modules", [])),
            status="pending",
        )
        db.add(sprint)
        created.append(sprint.sprint_num)

    db.commit()
    return {"status": "initialized", "project_id": project_id, "sprint_count": len(created)}


# ─── List Sprints ─────────────────────────────────────────────────────────────
@router.get("/{project_id}")
def get_sprints(project_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_user)):
    sprints = (
        db.query(Sprint)
        .filter(Sprint.project_id == project_id)
        .order_by(Sprint.sprint_num)
        .all()
    )

    result = []
    for s in sprints:
        result.append({
            "id": s.id,
            "sprint_num": s.sprint_num,
            "goal": s.goal,
            "start_week": s.start_week,
            "end_week": s.end_week,
            "modules": json.loads(s.modules) if s.modules else [],
            "status": s.status,
            "risk_severity": s.risk_severity,
            "risk_notes": json.loads(s.risk_notes) if s.risk_notes else [],
            "engineer_notes": json.loads(s.engineer_notes) if s.engineer_notes else [],
            "recommendations": json.loads(s.recommendations) if s.recommendations else [],
            "risk_summary": s.risk_summary,
            "completion_rate": s.completion_rate,
            "completed_at": s.completed_at.isoformat() if s.completed_at else None,
        })

    return {"project_id": project_id, "sprints": result}


# ─── Update Sprint Status ─────────────────────────────────────────────────────
@router.put("/{project_id}/{sprint_num}/status")
def update_sprint_status(
    project_id: int,
    sprint_num: int,
    payload: dict,
    db: Session = Depends(get_db),
    engineer: User = Depends(require_engineer),
):
    """
    Engineer updates sprint status and optionally provides completed modules.
    On 'completed' status → triggers AI risk reassessment automatically.
    Payload: { status: "pending"|"in_progress"|"completed", completed_modules?: list[str],
               domain?: str, timeline_remaining?: int, budget_remaining?: float }
    """
    sprint = (
        db.query(Sprint)
        .filter(Sprint.project_id == project_id, Sprint.sprint_num == sprint_num)
        .first()
    )
    if not sprint:
        raise HTTPException(404, f"Sprint {sprint_num} not found for project {project_id}")

    new_status = payload.get("status", sprint.status)
    if new_status not in ("pending", "in_progress", "completed"):
        raise HTTPException(400, "status must be pending, in_progress, or completed")

    sprint.status = new_status
    sprint.updated_by = engineer.id

    ai_result = None

    if new_status == "completed":
        sprint.completed_at = datetime.utcnow()
        modules = json.loads(sprint.modules) if sprint.modules else []
        completed_modules = payload.get("completed_modules", modules)
        domain = payload.get("domain", "Software")
        timeline_remaining = payload.get("timeline_remaining", 10)
        budget_remaining = payload.get("budget_remaining", 5.0)
        sprint_duration = (sprint.end_week or 0) - (sprint.start_week or 0) + 1

        # Trigger AI reassessment
        ai_result = _call_ai_reassess({
            "sprint_num": sprint_num,
            "completed_modules": completed_modules,
            "planned_modules": modules,
            "domain": domain,
            "timeline_remaining": timeline_remaining,
            "budget_remaining": budget_remaining,
            "sprint_duration": sprint_duration,
        })

        if ai_result:
            sprint.risk_severity = ai_result.get("severity", "LOW")
            sprint.risk_notes = json.dumps(ai_result.get("risks", []))
            sprint.engineer_notes = json.dumps(ai_result.get("notes_for_engineers", []))
            sprint.recommendations = json.dumps(ai_result.get("next_sprint_recommendations", []))
            sprint.risk_summary = ai_result.get("summary", "")
            sprint.completion_rate = ai_result.get("completion_rate", 100.0)

        # Carry over incomplete modules to next sprint
        incomplete = [m for m in modules if m not in (completed_modules or [])]
        if incomplete:
            next_sprint = (
                db.query(Sprint)
                .filter(Sprint.project_id == project_id, Sprint.sprint_num == sprint_num + 1)
                .first()
            )
            if next_sprint:
                next_modules = json.loads(next_sprint.modules) if next_sprint.modules else []
                next_sprint.modules = json.dumps(next_modules + incomplete)
                note = f"Carried over {len(incomplete)} module(s) from Sprint {sprint_num}: " + ", ".join(incomplete[:5])
                next_notes = json.loads(next_sprint.engineer_notes) if next_sprint.engineer_notes else []
                next_sprint.engineer_notes = json.dumps(next_notes + [note])

        # Reduce project budget proportionally to completed modules and notify
        try:
            project = db.query(Project).filter(Project.project_id == project_id).first()
            if project:
                if project.estimated_budget:
                    all_sprints = db.query(Sprint).filter(Sprint.project_id == project_id).all()
                    total_modules = 0
                    for s in all_sprints:
                        ms = json.loads(s.modules) if s.modules else []
                        total_modules += len(ms)
                    completed_count = len(completed_modules or [])
                    if total_modules > 0 and completed_count > 0:
                        per_module_cost = float(project.estimated_budget) / float(total_modules)
                        project.estimated_budget = max(0.0, float(project.estimated_budget) - per_module_cost * completed_count)
                        db.add(project)

                # If risk is HIGH, notify both engineer and customer
                if ai_result and ai_result.get("severity") == "HIGH":
                    # Notify owner
                    if project.owner_id:
                        notify_alert(
                            db, 
                            project.owner_id, 
                            "High Risk Detected", 
                            f"The AI has flagged a High Risk in Sprint {sprint_num} of your project '{project.project_title or project.domain}'. Please review the assessment."
                        )
                    # Notify all engineers
                    engineers = db.query(User).filter(User.role == "engineer").all()
                    for eng in engineers:
                        notify_alert(
                            db, 
                            eng.id, 
                            "Critical Project Risk", 
                            f"AI flagged High Risk in {project.domain} project (ID {project.project_id}). Please review the assessment."
                        )

                # Notify customer of delivery
                if project.owner_id:
                    create_notification(
                        db, 
                        project.owner_id, 
                        "🚀 Sprint Delivered!", 
                        f"Sprint {sprint_num} of your project '{project.project_title or project.domain}' has been completed and delivered.",
                        "sprints"
                    )
        except Exception:
            pass

    db.commit()
    db.refresh(sprint)

    return {
        "status": "updated",
        "sprint_num": sprint_num,
        "new_status": sprint.status,
        "ai_assessment": ai_result,
    }


# ─── Project Summary ──────────────────────────────────────────────────────────
@router.get("/{project_id}/summary")
def get_project_summary(project_id: int, db: Session = Depends(get_db),
                        current_user: User = Depends(get_current_user)):
    sprints = db.query(Sprint).filter(Sprint.project_id == project_id).all()
    if not sprints:
        return {"project_id": project_id, "total": 0, "completed": 0, "percent": 0, "highest_risk": None}

    total = len(sprints)
    completed = sum(1 for s in sprints if s.status == "completed")
    percent = round(completed / total * 100, 1) if total > 0 else 0

    severity_order = {"HIGH": 3, "MEDIUM": 2, "LOW": 1, None: 0}
    highest_risk = max(
        (s.risk_severity for s in sprints if s.risk_severity),
        key=lambda x: severity_order.get(x, 0),
        default=None
    )

    in_progress = sum(1 for s in sprints if s.status == "in_progress")
    pending = sum(1 for s in sprints if s.status == "pending")

    return {
        "project_id": project_id,
        "total": total,
        "completed": completed,
        "in_progress": in_progress,
        "pending": pending,
        "percent": percent,
        "highest_risk": highest_risk,
    }
