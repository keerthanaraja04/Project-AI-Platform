import os
import smtplib
import random
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import UserOTP, User, Notification

# Gmail Config (Should be in env vars)
SMTP_SERVER = os.environ.get("SMTP_SERVER", "smtp.gmail.com")
SMTP_PORT = int(os.environ.get("SMTP_PORT", 587))
SMTP_USER = os.environ.get("SMTP_USER", "")
SMTP_PASS = os.environ.get("SMTP_PASS", "")

def send_email(to_email: str, subject: str, body: str):
    """Sends a real email via Gmail SMTP."""
    if not SMTP_USER or not SMTP_PASS:
        print("\n" + "="*50)
        print(f"DEBUG: MOCK EMAIL SENT")
        print(f"TO: {to_email}")
        print(f"SUBJECT: {subject}")
        print(f"BODY: {body}")
        print("="*50 + "\n")
        return True

    try:
        msg = MIMEMultipart()
        msg["From"] = SMTP_USER
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.attach(MIMEText(body, "plain"))

        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USER, SMTP_PASS)
        server.send_message(msg)
        server.quit()
        return True
    except Exception as e:
        print(f"Email error: {e}")
        return False

def send_sms(phone: str, message: str):
    """Mocks SMS sending for now. Could be integrated with Twilio/etc."""
    print("\n" + "="*50)
    print(f"DEBUG: MOCK SMS SENT")
    print(f"PHONE: {phone}")
    print(f"MESSAGE: {message}")
    print("="*50 + "\n")
    return True

def generate_otp(db: Session, user_id: int, otp_type: str):
    """Generates a 6-digit OTP and stores it."""
    code = "".join([str(random.randint(0, 9)) for _ in range(6)])
    expires_at = datetime.utcnow() + timedelta(minutes=10)
    
    # Invalidate previous OTPs of same type for user
    db.query(UserOTP).filter(UserOTP.user_id == user_id, UserOTP.otp_type == otp_type).update({"is_used": True})
    
    otp = UserOTP(
        user_id=user_id,
        otp_type=otp_type,
        otp_code=code,
        expires_at=expires_at
    )
    db.add(otp)
    db.commit()
    return code

def send_verification_otp(db: Session, user_id: int, email: str = None, phone: str = None):
    """Generates and sends OTPs for email and/or phone."""
    if email:
        code = generate_otp(db, user_id, "email")
        send_email(email, "Your Verification OTP", f"Your OTP for verification is: {code}. It expires in 10 minutes.")
    
    if phone:
        code = generate_otp(db, user_id, "phone")
        send_sms(phone, f"Your verification OTP is: {code}. It expires in 10 minutes.")

def send_password_reset_otp(db: Session, user_id: int, email: str):
    """Generates and sends a password reset OTP via email."""
    code = generate_otp(db, user_id, "password_reset")
    send_email(email, "Password Reset OTP", f"Your OTP for password reset is: {code}. It expires in 10 minutes. If you did not request this, please ignore.")

def verify_otp(db: Session, user_id: int, otp_type: str, code: str):
    """Verifies an OTP and updates verification status."""
    otp = db.query(UserOTP).filter(
        UserOTP.user_id == user_id,
        UserOTP.otp_type == otp_type,
        UserOTP.otp_code == code,
        UserOTP.is_used == False,
        UserOTP.expires_at > datetime.utcnow()
    ).first()

    if not otp:
        return False

    otp.is_used = True
    user = db.query(User).filter(User.id == user_id).first()
    if otp_type == "email":
        user.is_email_verified = True
    elif otp_type == "phone":
        user.is_phone_verified = True
    
    db.commit()
    return True

def notify_project_finished(db: Session, project_id: int, customer_id: int, title: str):
    """Notifies customer when a project is finished."""
    user = db.query(User).filter(User.id == customer_id).first()
    if not user: return
    
    message = f"Congratulations! Your project '{title}' (ID {project_id}) has been marked as COMPLETED. You can now view the final results and documentation in your dashboard."
    
    # Create persistent notification
    notif = Notification(user_id=customer_id, title="🎉 Project Completed", message=message, link="project-tab")
    db.add(notif)
    db.commit()

    # Send external notifications
    if user.email and user.is_email_verified:
        send_email(user.email, "Project Completed: " + title, message)
    
    if user.phone_number and user.is_phone_verified:
        send_sms(user.phone_number, "Project Completed: " + title + ". Check your dashboard for details.")

def notify_alert(db: Session, user_id: int, title: str, message: str):
    """Sends an alert notification to a user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user: return

    # Create persistent notification
    notif = Notification(user_id=user_id, title=f"⚠️ {title}", message=message)
    db.add(notif)
    db.commit()

    # Send external notifications
    if user.email and user.is_email_verified:
        send_email(user.email, f"Alert: {title}", message)
    
    if user.phone_number and user.is_phone_verified:
        send_sms(user.phone_number, f"Alert: {title}. {message}")

def notify_staff_of_interest(db: Session, project_id: int, customer_id: int, package_name: str = None):
    """Notifies admin/staff when a customer is interested in a package."""
    from app.models import Project, Lead, Notification
    
    customer = db.query(User).filter(User.id == customer_id).first()
    project = db.query(Project).filter(Project.project_id == project_id).first()
    
    if not customer or not project: return
    
    # Create a Lead record
    new_lead = Lead(project_id=project_id, customer_id=customer_id, package_name=package_name)
    db.add(new_lead)
    
    # Get all admin and staff users
    staff_members = db.query(User).filter(User.role.in_(["admin", "staff"])).all()
    
    interest_text = f"interested in the '{package_name}' package" if package_name else "wants to discuss the project"
    subject = f"New Lead: {customer.name} is interested in Project #{project_id}"
    message = (
        f"Customer {customer.name} (ID: {customer.id}, Email: {customer.email}, Phone: {customer.phone_number}) "
        f"is {interest_text} for project '{project.project_title or project.domain}' (ID: {project_id}).\n\n"
        f"Project Domain: {project.domain}\n"
        f"Budget: ₹{project.estimated_budget}L\n"
        f"Timeline: {project.estimated_duration_weeks} weeks\n\n"
        f"Please contact the customer to finalize the package and assign an engineer."
    )

    for staff in staff_members:
        # Create persistent notification for staff
        notif = Notification(user_id=staff.id, title="🚀 New Project Lead", message=message, link="staff-leads")
        db.add(notif)
        
        # Send external notification to staff
        if staff.email and staff.is_email_verified:
            send_email(staff.email, subject, message)
            
    db.commit()
    print(f"DEBUG: Staff notified of interest from {customer.name} for project {project_id}")
