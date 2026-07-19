from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.database import get_db
from app.models import User, Lead, CustomerQuery, Project, Notification
from app.routers.auth import get_current_user

router = APIRouter(prefix="/staff", tags=["staff"])

def check_staff_role(user: User = Depends(get_current_user)):
    if user.role not in ["admin", "staff"]:
        raise HTTPException(status_code=403, detail="Access denied. Staff or Admin role required.")
    return user

@router.get("/leads")
def get_leads(db: Session = Depends(get_db), user: User = Depends(check_staff_role)):
    """Fetch all project leads for staff to review."""
    from app.models import ProjectAssignment
    leads = db.query(Lead).order_by(Lead.created_at.desc()).all()
    result = []
    for lead in leads:
        customer = db.query(User).filter(User.id == lead.customer_id).first()
        project = db.query(Project).filter(Project.project_id == lead.project_id).first()
        
        # Get team lead (assigned engineer)
        team_lead = None
        if project:
            assignment = db.query(ProjectAssignment).filter(ProjectAssignment.project_id == project.project_id).first()
            if assignment:
                engineer = db.query(User).filter(User.id == assignment.engineer_id).first()
                team_lead = engineer.name if engineer else None

        result.append({
            "id": lead.id,
            "project_id": lead.project_id,
            "project_title": project.project_title if project else "Unknown",
            "project_domain": project.domain if project else "Unknown",
            "project_description": project.project_description if project else "",
            "customer_name": customer.name if customer else "Unknown",
            "customer_email": customer.email if customer else "Unknown",
            "customer_phone": customer.phone_number if customer else "Not Provided",
            "package_name": lead.package_name,
            "estimated_budget": round(project.estimated_budget, 2) if project and project.estimated_budget else 0,
            "estimated_duration_weeks": project.estimated_duration_weeks if project else 0,
            "status": lead.status,
            "team_lead": team_lead,
            "created_at": lead.created_at
        })
    return {"leads": result}

@router.post("/leads/{lead_id}/status")
def update_lead_status(lead_id: int, status: str, notes: str = None, db: Session = Depends(get_db), user: User = Depends(check_staff_role)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(404, "Lead not found")
    
    lead.status = status
    if notes:
        lead.staff_notes = notes
    
    # If lead is finalized, update project status to APPROVED
    if status == "RESOLVED":
        project = db.query(Project).filter(Project.project_id == lead.project_id).first()
        if project:
            project.status = "APPROVED"
            # Notify customer
            notif = Notification(
                user_id=project.owner_id,
                title="🚀 Project Approved!",
                message=f"Your project '{project.project_title}' has been finalized by our staff and is now APPROVED.",
                link="sprints"
            )
            db.add(notif)

    db.commit()
    return {"status": "success"}

@router.get("/queries")
def get_queries(db: Session = Depends(get_db), user: User = Depends(check_staff_role)):
    """Fetch all customer queries for staff."""
    from app.models import QueryMessage
    queries = db.query(CustomerQuery).order_by(CustomerQuery.updated_at.desc()).all()
    result = []
    for q in queries:
        customer = db.query(User).filter(User.id == q.customer_id).first()
        messages = db.query(QueryMessage).filter(QueryMessage.query_id == q.id).order_by(QueryMessage.created_at.asc()).all()
        result.append({
            "id": q.id,
            "customer_name": customer.name if customer else "Unknown",
            "customer_phone": customer.phone_number if customer else "Not Provided",
            "subject": q.subject,
            "status": q.status,
            "priority": q.priority,
            "created_at": q.created_at,
            "messages": [
                {
                    "id": m.id,
                    "sender_id": m.sender_id,
                    "sender_role": m.sender_role,
                    "message": m.message,
                    "created_at": m.created_at
                }
                for m in messages
            ]
        })
    return {"queries": result}

@router.get("/my-queries")
def get_my_queries(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Fetch only the current customer's queries."""
    from app.models import QueryMessage
    queries = db.query(CustomerQuery).filter(CustomerQuery.customer_id == user.id).order_by(CustomerQuery.updated_at.desc()).all()
    result = []
    for q in queries:
        messages = db.query(QueryMessage).filter(QueryMessage.query_id == q.id).order_by(QueryMessage.created_at.asc()).all()
        result.append({
            "id": q.id,
            "subject": q.subject,
            "status": q.status,
            "priority": q.priority,
            "created_at": q.created_at,
            "messages": [
                {
                    "id": m.id,
                    "sender_id": m.sender_id,
                    "sender_role": m.sender_role,
                    "message": m.message,
                    "created_at": m.created_at
                }
                for m in messages
            ]
        })
    return {"queries": result}

@router.post("/queries/{query_id}/reply")
def reply_to_query(query_id: int, reply: str, db: Session = Depends(get_db), user: User = Depends(check_staff_role)):
    from app.models import QueryMessage
    query = db.query(CustomerQuery).filter(CustomerQuery.id == query_id).first()
    if not query:
        raise HTTPException(404, "Query not found")
    
    if query.status == "CLOSED":
        raise HTTPException(400, "Cannot reply to a closed ticket.")

    new_msg = QueryMessage(
        query_id=query_id,
        sender_id=user.id,
        sender_role="staff",
        message=reply
    )
    db.add(new_msg)
    
    query.status = "PENDING" # Waiting for customer response
    query.staff_id = user.id
    query.updated_at = datetime.utcnow()
    
    # Notify customer
    notif = Notification(
        user_id=query.customer_id,
        title="📬 New Support Reply",
        message=f"Staff has replied to your query: '{query.subject}'",
        link="support"
    )
    db.add(notif)
    db.commit()
    return {"status": "success"}

@router.post("/queries/{query_id}/close")
def close_query(query_id: int, db: Session = Depends(get_db), user: User = Depends(check_staff_role)):
    query = db.query(CustomerQuery).filter(CustomerQuery.id == query_id).first()
    if not query:
        raise HTTPException(404, "Query not found")
    
    query.status = "CLOSED"
    query.updated_at = datetime.utcnow()
    db.commit()
    return {"status": "success"}

@router.post("/submit-query")
def submit_query(payload: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Endpoint for customers to submit a new query."""
    from app.models import QueryMessage
    msg_text = payload.get("message")
    if not msg_text:
        raise HTTPException(status_code=400, detail="Message content is required.")

    new_query = CustomerQuery(
        customer_id=user.id,
        project_id=payload.get("project_id"),
        subject=payload.get("subject"),
        message=msg_text, # Set this so the NOT NULL constraint in DB is satisfied
        priority=payload.get("priority", "MEDIUM")
    )
    db.add(new_query)
    db.flush() # Get ID

    initial_msg = QueryMessage(
        query_id=new_query.id,
        sender_id=user.id,
        sender_role="customer",
        message=msg_text
    )
    db.add(initial_msg)
    db.commit()
    return {"status": "success", "message": "Query submitted successfully.", "query_id": new_query.id}

@router.post("/queries/{query_id}/customer-reply")
def customer_reply(query_id: int, message: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from app.models import QueryMessage
    query = db.query(CustomerQuery).filter(CustomerQuery.id == query_id).first()
    if not query:
        raise HTTPException(404, "Query not found")
    
    if query.customer_id != user.id:
        raise HTTPException(403, "Access denied.")
    
    if query.status == "CLOSED":
        raise HTTPException(400, "Ticket is closed.")

    new_msg = QueryMessage(
        query_id=query_id,
        sender_id=user.id,
        sender_role="customer",
        message=message
    )
    db.add(new_msg)
    
    query.status = "OPEN" # Back to staff for review
    query.updated_at = datetime.utcnow()
    db.commit()
    return {"status": "success"}
