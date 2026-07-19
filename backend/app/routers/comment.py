from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import SprintComment, User, Sprint
from app.routers.auth import get_current_user
from app.utils.notifications import create_notification
from datetime import datetime

router = APIRouter(prefix="/comments")

@router.get("/{sprint_id}")
def get_comments(sprint_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Fetch all comments for a specific sprint."""
    comments = (
        db.query(SprintComment, User.name)
        .join(User, SprintComment.user_id == User.id)
        .filter(SprintComment.sprint_id == sprint_id)
        .order_by(SprintComment.created_at.asc())
        .all()
    )
    return {
        "comments": [
            {
                "id": c.SprintComment.id,
                "user_id": c.SprintComment.user_id,
                "user_name": c.name,
                "text": c.SprintComment.text,
                "created_at": c.SprintComment.created_at.isoformat(),
            }
            for c in comments
        ]
    }

@router.post("/{sprint_id}")
def add_comment(sprint_id: int, payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Add a new comment to a sprint."""
    text = payload.get("text")
    if not text:
        raise HTTPException(400, "Comment text is required")
        
    # Check if sprint exists
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(404, "Sprint not found")

    comment = SprintComment(
        sprint_id=sprint_id,
        user_id=current_user.id,
        text=text
    )
    db.add(comment)
    
    # Notify other participants
    from app.models import Project
    project = db.query(Project).filter(Project.project_id == sprint.project_id).first()
    if project:
        # If engineer commented, notify customer
        if current_user.role == "engineer" and project.owner_id:
            create_notification(
                db, 
                project.owner_id, 
                "💬 New Sprint Comment", 
                f"An engineer left a comment on Sprint {sprint.sprint_num} of your project.",
                "sprints"
            )
        # If customer commented, notify all engineers
        elif current_user.role == "customer":
            engineers = db.query(User).filter(User.role == "engineer").all()
            for eng in engineers:
                create_notification(
                    db, 
                    eng.id, 
                    "💬 Customer Feedback", 
                    f"A customer commented on {project.domain} project (Sprint {sprint.sprint_num}).",
                    "project-tab"
                )

    db.commit()
    db.refresh(comment)
    
    return {
        "status": "ok",
        "comment": {
            "id": comment.id,
            "user_id": comment.user_id,
            "user_name": current_user.name,
            "text": comment.text,
            "created_at": comment.created_at.isoformat(),
        }
    }

@router.put("/{comment_id}")
def update_comment(comment_id: int, payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Update an existing comment."""
    text = payload.get("text")
    if not text:
        raise HTTPException(400, "Comment text is required")
        
    comment = db.query(SprintComment).filter(SprintComment.id == comment_id).first()
    if not comment:
        raise HTTPException(404, "Comment not found")
        
    if comment.user_id != current_user.id:
        raise HTTPException(403, "You can only edit your own comments")
        
    comment.text = text
    comment.updated_at = datetime.utcnow()
    db.commit()
    return {"status": "ok", "message": "Comment updated"}

@router.delete("/{comment_id}")
def delete_comment(comment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Delete a comment."""
    comment = db.query(SprintComment).filter(SprintComment.id == comment_id).first()
    if not comment:
        raise HTTPException(404, "Comment not found")
        
    if comment.user_id != current_user.id:
        raise HTTPException(403, "You can only delete your own comments")
        
    db.delete(comment)
    db.commit()
    return {"status": "ok", "message": "Comment deleted"}
