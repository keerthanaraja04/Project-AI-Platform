"""
Payment Router — Simulated payment gateway for project payments.
Supports create-order, verify (simulated), and status check.
Designed so a real Razorpay/Stripe integration can replace the verification logic.
"""

import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Payment, Project, User
from app.routers.auth import get_current_user, require_admin
from app.services.notification_service import notify_alert

router = APIRouter(prefix="/payments", tags=["payments"])


def _generate_order_id() -> str:
    return f"ORD_{uuid.uuid4().hex[:12].upper()}"


def _generate_txn_id() -> str:
    return f"TXN_{uuid.uuid4().hex[:16].upper()}"


@router.post("/create-order")
def create_order(payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Create a payment order for a project."""
    project_id = payload.get("project_id")
    amount = payload.get("amount")

    if not project_id or not amount:
        raise HTTPException(400, "project_id and amount are required")

    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(404, "Project not found")

    # Check if there's already a completed payment for this project
    existing = (
        db.query(Payment)
        .filter(Payment.project_id == project_id, Payment.status == "COMPLETED")
        .first()
    )
    if existing:
        raise HTTPException(400, "Payment already completed for this project")

    order_id = _generate_order_id()

    payment = Payment(
        project_id=project_id,
        user_id=current_user.id,
        amount=float(amount),
        currency=payload.get("currency", "INR"),
        status="PENDING",
        order_id=order_id,
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)

    return {
        "order_id": order_id,
        "payment_id": payment.id,
        "amount": payment.amount,
        "currency": payment.currency,
        "status": payment.status,
        "project_id": project_id,
    }


@router.post("/verify")
def verify_payment(payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Verify and complete a payment.
    In production, this would validate with Razorpay/Stripe.
    Here it simulates success for any valid order_id + payment_method.
    """
    order_id = payload.get("order_id")
    payment_method = payload.get("payment_method", "card")

    if not order_id:
        raise HTTPException(400, "order_id is required")

    payment = db.query(Payment).filter(Payment.order_id == order_id).first()
    if not payment:
        raise HTTPException(404, "Payment order not found")

    if payment.status == "COMPLETED":
        raise HTTPException(400, "Payment already completed")

    # Simulate payment verification (always succeeds)
    txn_id = _generate_txn_id()

    payment.status = "COMPLETED"
    payment.payment_method = payment_method
    payment.transaction_id = txn_id
    payment.completed_at = datetime.utcnow()

    # Transition project from PENDING_PAYMENT to APPROVED
    project = db.query(Project).filter(Project.project_id == payment.project_id).first()
    if project and project.status == "PENDING_PAYMENT":
        project.status = "APPROVED"
        notify_alert(
            db, 
            payment.user_id, 
            "Payment Received", 
            f"We have received your payment of ₹{payment.amount}L for project '{project.project_title or project.domain}'. Your project is now APPROVED and will be assigned to an engineer shortly."
        )

    db.commit()
    db.refresh(payment)

    return {
        "status": "success",
        "order_id": order_id,
        "transaction_id": txn_id,
        "payment_method": payment_method,
        "amount": payment.amount,
        "currency": payment.currency,
        "project_id": payment.project_id,
        "completed_at": payment.completed_at.isoformat() if payment.completed_at else None,
    }


@router.get("/status/{project_id}")
def payment_status(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get payment status for a project."""
    payment = (
        db.query(Payment)
        .filter(Payment.project_id == project_id)
        .order_by(Payment.created_at.desc())
        .first()
    )
    if not payment:
        return {"status": "no_payment", "project_id": project_id}

    return {
        "payment_id": payment.id,
        "order_id": payment.order_id,
        "amount": payment.amount,
        "currency": payment.currency,
        "status": payment.status,
        "payment_method": payment.payment_method,
        "transaction_id": payment.transaction_id,
        "project_id": payment.project_id,
        "created_at": payment.created_at.isoformat() if payment.created_at else None,
        "completed_at": payment.completed_at.isoformat() if payment.completed_at else None,
    }


@router.get("/admin/summary")
def payment_summary(db: Session = Depends(get_db), admin=Depends(require_admin)):
    """Admin-only: Get payment summary stats."""
    all_payments = db.query(Payment).all()
    completed = [p for p in all_payments if p.status == "COMPLETED"]
    pending = [p for p in all_payments if p.status == "PENDING"]

    total_collected = sum(p.amount for p in completed)
    total_pending = sum(p.amount for p in pending)

    # Payment method breakdown
    method_breakdown = {}
    for p in completed:
        method = p.payment_method or "unknown"
        method_breakdown[method] = method_breakdown.get(method, 0) + p.amount

    return {
        "total_payments": len(all_payments),
        "completed_count": len(completed),
        "pending_count": len(pending),
        "total_collected_lakhs": round(total_collected, 2),
        "total_pending_lakhs": round(total_pending, 2),
        "method_breakdown": {k: round(v, 2) for k, v in method_breakdown.items()},
    }
