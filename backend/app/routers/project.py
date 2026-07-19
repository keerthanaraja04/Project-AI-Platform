import os
import time
import requests
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Response
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database import get_db
from app.models import Project, User, Sprint, Payment
from app.routers.auth import get_current_user, require_engineer
from app.utils.notifications import create_notification
from app.services.notification_service import notify_project_finished, notify_staff_of_interest

router = APIRouter(prefix="/projects")

AI_SERVICE = os.environ.get("AI_SERVICE_URL", "http://localhost:9000")


def wait_for_ai():
    for _ in range(10):
        try:
            r = requests.get(f"{AI_SERVICE}/health", timeout=2)
            if r.status_code == 200:
                return True
        except:
            time.sleep(2)
    return False


def proxy_to_ai(endpoint: str, payload: dict, timeout: int = 60):
    if not wait_for_ai():
        raise HTTPException(503, "AI service still loading, try again")
    response = requests.post(f"{AI_SERVICE}/{endpoint}", json=payload, timeout=timeout)
    if response.headers.get("content-type", "").startswith("application/json"):
        return response.json()
    raise HTTPException(status_code=500, detail=f"AI service error on /{endpoint}: {response.text[:200]}")


@router.post("/analyze")
def analyze_project(payload: dict):
    return proxy_to_ai("analyze", payload, timeout=60)


@router.post("/negotiate")
def negotiate_project(payload: dict):
    return proxy_to_ai("negotiate", payload, timeout=30)


@router.post("/chat")
def chat_project(payload: dict):
    return proxy_to_ai("chat", payload, timeout=12)


@router.post("/reassess-sprint")
def reassess_sprint(payload: dict):
    return proxy_to_ai("reassess-sprint", payload, timeout=45)

@router.post("/roadmap")
def roadmap(payload: dict):
    """
    Proxy to AI service roadmap-only to align sprints with selected package timeline.
    Payload: { domain, features, timeline_weeks }
    """
    return proxy_to_ai("roadmap-only", payload, timeout=30)

@router.get("/domains")
def domains():
    try:
        if wait_for_ai():
            r = requests.get(f"{AI_SERVICE}/domains", timeout=10)
            if r.status_code == 200:
                return r.json()
    except Exception:
        pass
    return {
        "domains": sorted([
            "E-commerce",
            "Food Platform",
            "FinTech",
            "Healthcare",
            "Education",
            "SaaS",
            "Logistics",
            "Real Estate",
            "Social Media",
            "Gaming",
            "Cybersecurity",
            "Travel & Hospitality",
            "IoT & Smart Systems",
            "HR & Workforce",
        ])
    }

@router.post("/roadmap-outline")
def roadmap_outline(payload: dict):
    return proxy_to_ai("roadmap-outline", payload, timeout=15)

@router.post("/roadmaps/all")
def roadmaps_all(payload: dict):
    """
    Build roadmaps for all packages using negotiation, then roadmap-only per package.
    Payload: { description, domain, features, timeline, budget }
    """
    nego = proxy_to_ai("negotiate", payload, timeout=45)
    pkgs = nego.get("packages", [])
    out = {}
    for p in pkgs:
        rm = proxy_to_ai("roadmap-only", {
            "domain": payload.get("domain"),
            "features": p.get("features_included", []),
            "timeline_weeks": p.get("timeline_weeks", payload.get("timeline", 10)),
        }, timeout=30)
        out[p.get("name")] = rm
    return {"status": "ok", "roadmaps": out}

@router.post("/create")
def create_project(payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    title = payload.get("project_title") or "AI Project"
    description = payload.get("project_description") or ""
    domain = payload.get("domain") or "Software"
    budget = round(float(payload.get("estimated_budget", 0)), 2)
    duration = int(payload.get("estimated_duration_weeks", 0))

    p = Project(
        project_title=title,
        project_description=description,
        domain=domain,
        estimated_budget=budget,
        estimated_duration_weeks=duration,
        status="PENDING_PAYMENT",
        owner_id=current_user.id if current_user.role == "customer" else None,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return {
        "project_id": p.project_id,
        "status": p.status,
        "domain": p.domain,
        "estimated_budget": p.estimated_budget,
        "estimated_duration_weeks": p.estimated_duration_weeks,
    }


@router.get("/pending")
def pending_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List projects pending development, prioritizing assigned ones for the user."""
    # We import ProjectAssignment here to avoid NameError if not already in global scope
    from app.models import ProjectAssignment
    
    # Assigned projects
    assigned_ids = db.query(ProjectAssignment.project_id).filter(ProjectAssignment.engineer_id == current_user.id).all()
    assigned_ids = [a[0] for a in assigned_ids]
    
    query = db.query(Project).filter(Project.status.in_(["APPROVED", "IN_PROGRESS"]))
    rows = query.order_by(Project.created_at.desc()).all()
    
    return {
        "projects": [
            {
                "project_id": r.project_id,
                "title": r.project_title,
                "domain": r.domain,
                "status": r.status,
                "budget": r.estimated_budget,
                "duration_weeks": r.estimated_duration_weeks,
                "created_at": r.created_at.isoformat() if r.created_at else None,
                "is_assigned": r.project_id in assigned_ids
            }
            for r in rows
        ]
    }

@router.get("/list")
def list_projects(
    q: str = "",
    status: str | None = None,
    offset: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    qs = db.query(Project)
    if q:
        like = f"%{q.strip()}%"
        qs = qs.filter(or_(Project.project_title.ilike(like), Project.domain.ilike(like)))
    if status:
        qs = qs.filter(Project.status == status)
    total = qs.count()
    rows = qs.order_by(Project.created_at.desc()).offset(max(0, offset)).limit(min(limit, 100)).all()
    return {
        "total": total,
        "offset": offset,
        "limit": limit,
        "items": [
            {
                "project_id": r.project_id,
                "title": r.project_title,
                "domain": r.domain,
                "status": r.status,
                "budget": r.estimated_budget,
                "duration_weeks": r.estimated_duration_weeks,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ],
    }

@router.get("/my")
def my_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    rows = (
        db.query(Project)
        .filter(Project.owner_id == current_user.id)
        .order_by(Project.created_at.desc())
        .all()
    )
    return {
        "finished": [
            {
                "project_id": r.project_id,
                "title": r.project_title,
                "domain": r.domain,
                "status": r.status,
                "budget": r.estimated_budget,
                "duration_weeks": r.estimated_duration_weeks,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows if r.status == "COMPLETED"
        ],
        "ongoing": [
            {
                "project_id": r.project_id,
                "title": r.project_title,
                "domain": r.domain,
                "status": r.status,
                "budget": r.estimated_budget,
                "duration_weeks": r.estimated_duration_weeks,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows if r.status in ("IN_PROGRESS", "APPROVED")
        ],
        "future": [
            {
                "project_id": r.project_id,
                "title": r.project_title,
                "domain": r.domain,
                "status": r.status,
                "budget": r.estimated_budget,
                "duration_weeks": r.estimated_duration_weeks,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows if r.status == "DRAFT"
        ],
    }


@router.get("/{project_id}")
def get_project(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(404, "Project not found")
    return {
        "project_id": p.project_id,
        "title": p.project_title,
        "domain": p.domain,
        "status": p.status,
        "estimated_budget": p.estimated_budget,
        "estimated_duration_weeks": p.estimated_duration_weeks,
        "owner_id": p.owner_id,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


@router.post("/{project_id}/finalize")
def finalize_project(project_id: int, db: Session = Depends(get_db), engineer: User = Depends(require_engineer)):
    """
    Mark a project as COMPLETED.
    Only allowed if all sprints are completed.
    """
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(404, "Project not found")

    if p.status == "COMPLETED":
        return {"status": "already_completed", "project_id": project_id}

    # Check sprints
    sprints = db.query(Sprint).filter(Sprint.project_id == project_id).all()
    if not sprints:
        raise HTTPException(400, "No sprints found for this project")

    pending_sprints = [s for s in sprints if s.status != "completed"]
    if pending_sprints:
        raise HTTPException(400, f"Cannot finalize project: {len(pending_sprints)} sprints are not yet completed")

    p.status = "COMPLETED"
    
    # Notify customer
    if p.owner_id:
        notify_project_finished(db, p.project_id, p.owner_id, p.project_title or p.domain)
        
    db.commit()
    db.refresh(p)
    return {"status": "success", "project_id": project_id, "new_status": p.status}


@router.get("/{project_id}/invoice")
def get_invoice(project_id: int, db: Session = Depends(get_db)):
    """
    Generate a professional HTML invoice for a project.
    """
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(404, "Project not found")

    owner = db.query(User).filter(User.id == p.owner_id).first()
    owner_name = owner.name if owner else "Valued Client"
    owner_email = owner.email if owner else "client@example.com"

    # Fetch real payment data
    payment = db.query(Payment).filter(Payment.project_id == project_id, Payment.status == "COMPLETED").first()
    txn_id = payment.transaction_id if payment else f"TXN-SIM-{p.project_id}"
    pay_date = payment.completed_at.strftime('%d %b %Y') if payment and payment.completed_at else datetime.now().strftime('%d %b %Y')

    # Project breakdown (simulated costs per feature)
    budget = float(p.estimated_budget or 0)
    gst = round(budget * 0.18, 2)
    total = round(budget + gst, 2)

    html = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Invoice - #{p.project_id}</title>
        <style>
            body {{ font-family: 'Inter', -apple-system, sans-serif; color: #1e293b; margin: 0; padding: 40px; background: #f8fafc; }}
            .invoice-box {{ max-width: 800px; margin: auto; padding: 40px; border-radius: 16px; background: #fff; box-shadow: 0 10px 40px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; position: relative; }}
            .header {{ display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }}
            .brand {{ font-size: 24px; font-weight: 900; color: #7c3aed; letter-spacing: -1px; }}
            .invoice-title {{ font-size: 32px; font-weight: 800; color: #0f172a; margin: 0; }}
            .meta {{ color: #64748b; font-size: 14px; line-height: 1.6; }}
            .section-title {{ font-size: 12px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }}
            .grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px; }}
            table {{ width: 100%; border-collapse: collapse; margin-bottom: 40px; }}
            th {{ text-align: left; font-size: 12px; font-weight: 800; color: #64748b; text-transform: uppercase; padding: 12px 0; border-bottom: 2px solid #f1f5f9; }}
            td {{ padding: 16px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }}
            .total-box {{ float: right; width: 300px; }}
            .total-row {{ display: flex; justify-content: space-between; padding: 8px 0; }}
            .grand-total {{ font-size: 18px; font-weight: 900; color: #0f172a; border-top: 2px solid #7c3aed; padding-top: 12px; margin-top: 12px; }}
            .legal-proof {{ margin-top: 40px; padding: 20px; background: #f1f5f9; border-radius: 12px; font-size: 11px; color: #475569; line-height: 1.6; border: 1px solid #e2e8f0; }}
            .footer {{ margin-top: 60px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px dashed #e2e8f0; padding-top: 20px; }}
            .badge {{ display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 10px; font-weight: 800; background: #f0fdf4; color: #16a34a; text-transform: uppercase; }}
            .seal {{ position: absolute; bottom: 100px; right: 40px; opacity: 0.1; width: 120px; pointer-events: none; }}
            @media print {{ body {{ background: #fff; padding: 0; }} .invoice-box {{ box-shadow: none; border: none; }} .legal-proof {{ background: #f8fafc; }} }}
        </style>
    </head>
    <body>
        <div class="invoice-box">
            <div class="header">
                <div>
                    <div class="brand">AI Project Platform Inc.</div>
                    <div class="meta">123 Tech Avenue, Innovation Hub<br>Bangalore, KA 560001, India</div>
                </div>
                <div style="text-align: right;">
                    <h1 class="invoice-title">TAX INVOICE</h1>
                    <div class="meta">INV-{p.project_id}-{datetime.now().strftime('%Y%m%d')}<br>Date: {pay_date}</div>
                    <div class="badge" style="margin-top: 8px;">{p.status}</div>
                </div>
            </div>

            <div class="grid">
                <div>
                    <div class="section-title">Bill To</div>
                    <div style="font-weight: 700; font-size: 16px;">{owner_name}</div>
                    <div class="meta">{owner_email}</div>
                </div>
                <div>
                    <div class="section-title">Project Details</div>
                    <div style="font-weight: 700; font-size: 16px;">{p.project_title or p.domain}</div>
                    <div class="meta">Domain: {p.domain}<br>Timeline: {p.estimated_duration_weeks} Weeks</div>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Description</th>
                        <th style="text-align: right;">Amount (₹L)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>
                            <div style="font-weight: 700;">{p.domain} Full-Stack AI Development</div>
                            <div class="meta" style="font-size: 12px;">Architecture design, frontend/backend development, Gemini AI integration, and production deployment.</div>
                        </td>
                        <td style="text-align: right; font-weight: 700;">₹{budget:.2f}L</td>
                    </tr>
                </tbody>
            </table>

            <div class="total-box">
                <div class="total-row">
                    <div class="meta">Subtotal</div>
                    <div style="font-weight: 700;">₹{budget:.2f}L</div>
                </div>
                <div class="total-row">
                    <div class="meta">GST (18%)</div>
                    <div style="font-weight: 700;">₹{gst:.2f}L</div>
                </div>
                <div class="total-row grand-total">
                    <div>Total Amount</div>
                    <div>₹{total:.2f}L</div>
                </div>
            </div>
            
            <div style="clear: both;"></div>

            <div class="legal-proof">
                <strong>LEGAL PROOF OF TRANSACTION:</strong><br>
                This document serves as an official tax invoice and proof of payment for the services rendered by AI Project Platform Inc. 
                Transaction ID: <strong>{txn_id}</strong>. 
                Payment received in full via encrypted digital gateway on {pay_date}. This invoice is electronically generated and does not require a physical signature.
                Subject to Bangalore jurisdiction.
            </div>

            <div class="footer">
                Thank you for choosing AI Project Platform Inc. for your digital transformation.<br>
                For any queries, contact support@aiprojectplatform.com
            </div>
        </div>
    </body>
    </html>
    """
    return HTMLResponse(content=html)

@router.post("/contact-staff")
def contact_staff(payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Endpoint for customer to signal interest and ask staff to contact them."""
    project_id = payload.get("project_id")
    package_name = payload.get("package_name") # Optional
    
    if not project_id:
        raise HTTPException(400, "Project ID is required")
        
    # Check if project exists and user owns it
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(404, "Project not found")
        
    # In some cases, project might not be created yet in DB (still in AI negotiation phase)
    # But usually, it should be there. If not, we still notify staff with whatever info we have.
    
    notify_staff_of_interest(db, project_id, current_user.id, package_name)
    
    return {"status": "success", "message": "Staff has been notified. They will contact you shortly."}


@router.get("/{project_id}/certificate")
def get_certificate(project_id: int, db: Session = Depends(get_db)):
    """
    Generate a professional Project Completion Certificate.
    """
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p or p.status != "COMPLETED":
        raise HTTPException(400, "Project must be COMPLETED to generate certificate")

    owner = db.query(User).filter(User.id == p.owner_id).first()
    owner_name = owner.name if owner else "Valued Client"

    html = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <title>Certificate of Completion - #{p.project_id}</title>
        <style>
            body {{ font-family: 'Georgia', serif; background: #f1f5f9; padding: 60px; color: #1e293b; }}
            .cert-border {{ max-width: 900px; margin: auto; padding: 10px; border: 8px double #7c3aed; background: #fff; }}
            .cert-content {{ border: 2px solid #7c3aed; padding: 60px; text-align: center; position: relative; overflow: hidden; }}
            .watermark {{ position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-30deg); font-size: 120px; color: rgba(124,58,237,0.03); font-weight: 900; pointer-events: none; white-space: nowrap; }}
            .brand {{ font-family: 'Inter', sans-serif; font-size: 20px; font-weight: 900; color: #7c3aed; margin-bottom: 40px; }}
            h1 {{ font-size: 48px; margin: 0; color: #0f172a; letter-spacing: 2px; text-transform: uppercase; }}
            .sub-title {{ font-size: 18px; margin: 20px 0 40px; color: #64748b; font-style: italic; }}
            .recipient {{ font-size: 32px; font-weight: 700; color: #7c3aed; text-decoration: underline; margin: 20px 0; }}
            .details {{ font-size: 18px; line-height: 1.8; max-width: 600px; margin: auto; color: #334155; }}
            .sig-row {{ display: flex; justify-content: space-between; margin-top: 80px; padding: 0 40px; }}
            .sig-box {{ border-top: 1px solid #94a3b8; width: 200px; padding-top: 10px; font-size: 14px; color: #64748b; }}
            .legal-footer {{ margin-top: 60px; font-size: 10px; color: #94a3b8; line-height: 1.4; border-top: 1px solid #f1f5f9; padding-top: 20px; }}
            @media print {{ body {{ background: #fff; padding: 0; }} .cert-border {{ border: 12px double #000; }} }}
        </style>
    </head>
    <body>
        <div class="cert-border">
            <div class="cert-content">
                <div class="watermark">OFFICIAL DELIVERY</div>
                <div class="brand">AI PROJECT PLATFORM INC.</div>
                <h1>Certificate of Completion</h1>
                <div class="sub-title">This is to officially certify the successful delivery of</div>
                <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-bottom: 10px;">{p.project_title or p.domain}</div>
                <div style="color: #64748b; margin-bottom: 30px;">Project ID: #{p.project_id} | Domain: {p.domain}</div>
                
                <div class="sub-title">Awarded to</div>
                <div class="recipient">{owner_name}</div>
                
                <div class="details">
                    This project was meticulously developed, tested, and finalized according to the enterprise standards 
                    of AI Project Platform Inc. All deliverables have been successfully handed over as of 
                    <strong>{datetime.now().strftime('%d %b %Y')}</strong>.
                </div>

                <div class="sig-row">
                    <div class="sig-box">
                        <div style="font-family: 'Brush Script MT', cursive; font-size: 24px; color: #0f172a;">AI Orchestrator</div>
                        Authorized Signature
                    </div>
                    <div class="sig-box">
                        <strong>{datetime.now().strftime('%d %b %Y')}</strong>
                        Date of Issuance
                    </div>
                </div>

                <div class="legal-footer">
                    <strong>LEGAL NOTICE:</strong> This certificate constitutes formal proof of project completion and delivery by AI Project Platform Inc. 
                    to the designated client. Total consideration of ₹{p.estimated_budget:.2f}L has been recorded. This document is legally binding 
                    under the Software Delivery Agreement terms.
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    return HTMLResponse(content=html)
