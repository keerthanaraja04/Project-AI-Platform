from sqlalchemy.orm import Session
from app.models import Notification

def create_notification(db: Session, user_id: int, title: str, message: str, link: str = None):
    """Utility to create a persistent notification for a user."""
    n = Notification(
        user_id=user_id,
        title=title,
        message=message,
        link=link
    )
    db.add(n)
    db.commit()
    return n
