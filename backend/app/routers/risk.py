from fastapi import APIRouter

router = APIRouter(prefix="/risk")

@router.get("/{project_id}")
def get_risk(project_id: int):
    return {
        "project_id": project_id,
        "risk": "MEDIUM"
    }
