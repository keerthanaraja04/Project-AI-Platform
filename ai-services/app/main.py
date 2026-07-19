from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from app.orchestrator.ai_pipeline import run_pipeline
from app.negotiator.negotiation_engine import negotiate
from app.negotiator.chat_engine import chat, clear_session
from app.orchestrator.sprint_reassessor import reassess
from app.orchestrator.roadmap_generator import generate_roadmap
from app.orchestrator.roadmap_image import generate_roadmap_image
from app.orchestrator.roadmap_text_formatter import format_roadmap_text
from app.negotiator.tradeoff_rules import DOMAIN_TRADEOFFS
from app.orchestrator.roadmap_rules import DOMAIN_ROADMAP
import os

app = FastAPI(title="AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("generated", exist_ok=True)
app.mount("/generated", StaticFiles(directory="generated"), name="generated")


@app.post("/analyze")
def analyze(payload: dict):
    return run_pipeline(payload)


@app.post("/negotiate")
def negotiate_endpoint(payload: dict):
    return negotiate(payload)


@app.post("/chat")
def chat_endpoint(payload: dict):
    """
    AI chat negotiation endpoint.
    Payload: { session_id, message, context? }
    """
    session_id = payload.get("session_id", "default")
    message = payload.get("message", "")
    context = payload.get("context", {})
    return chat(session_id, message, context)


@app.delete("/chat/{session_id}")
def clear_chat(session_id: str):
    clear_session(session_id)
    return {"status": "cleared", "session_id": session_id}


@app.post("/reassess-sprint")
def reassess_sprint(payload: dict):
    """
    Per-sprint AI risk reassessment endpoint.
    Payload: { sprint_num, completed_modules, planned_modules, domain,
               timeline_remaining, budget_remaining, sprint_duration? }
    """
    return reassess(payload)


@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/domains")
def domains():
    keys = set(list(DOMAIN_TRADEOFFS.keys()) + list(DOMAIN_ROADMAP.keys()))
    return {"domains": sorted(keys)}


@app.post("/roadmap-only")
def roadmap_only(payload: dict):
    """
    Generate roadmap only (used to align package timeline with sprints).
    Payload: { domain: str, features: list[str], timeline_weeks: int }
    """
    domain = payload.get("domain", "SaaS")
    features = payload.get("features", [])
    timeline_weeks = int(payload.get("timeline_weeks", 10))

    roadmap = generate_roadmap(domain=domain, features=features, timeline_weeks=timeline_weeks)
    roadmap_image = generate_roadmap_image(roadmap)
    roadmap_text = format_roadmap_text(roadmap)
    return {
        "status": "ok",
        "roadmap": roadmap,
        "roadmap_image": roadmap_image,
        "roadmap_text": roadmap_text,
    }


@app.post("/roadmap-outline")
def roadmap_outline(payload: dict):
    domain = payload.get("domain", "SaaS")
    features = payload.get("features", [])
    plan = DOMAIN_ROADMAP.get(domain, [])
    
    # Add simulated durations for Gantt visualization
    # In a real app, this would be calculated based on complexity
    phases = []
    current_week = 1
    for (p, items) in plan:
        duration = 2 # default 2 weeks per core phase
        phases.append({
            "name": p, 
            "modules": items,
            "start_week": current_week,
            "duration": duration
        })
        current_week += duration
        
    if features:
        # Features add a final extension phase
        duration = max(1, len(features) // 2)
        phases.append({
            "name": "Custom Feature Integration", 
            "modules": [f"{f.title()} Module" for f in features],
            "start_week": current_week,
            "duration": duration
        })
        
    return {"status": "ok", "domain": domain, "phases": phases, "total_weeks": current_week + duration - 1}
