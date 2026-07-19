from app.domain_model.predict import predict_domain
from app.risk_model.risk_engine import analyze_risk
from app.orchestrator.blueprint_generator import generate_blueprint
from app.orchestrator.blueprint_image import generate_blueprint_image
from app.orchestrator.roadmap_generator import generate_roadmap
from app.orchestrator.roadmap_image import generate_roadmap_image
from app.orchestrator.roadmap_text_formatter import format_roadmap_text


# -----------------------------
# Validation Helpers
# -----------------------------
def is_description_valid(text: str) -> bool:
    if not text:
        return False

    words = text.lower().split()

    # Allow short descriptions with known domain keywords
    domain_triggers = {
        "food", "restaurant", "delivery", "shop", "payment", "bank",
        "hospital", "doctor", "student", "course", "saas", "logistics",
        "property", "social", "game", "security", "travel", "hotel",
        "iot", "sensor", "hr", "payroll", "employee"
    }

    if len(words) < 3:
        if domain_triggers.intersection(set(words)):
            return True
        return False

    return True


def is_constraints_valid(timeline: int, budget: int) -> bool:
    return timeline > 0 and budget > 0


# -----------------------------
# MAIN AI PIPELINE
# -----------------------------
def run_pipeline(payload: dict):
    """
    Orchestrates:
    1. Domain Detection (14 domains)
    2. Risk Analysis
    3. Blueprint Generation (domain-specific)
    4. Roadmap Generation (Gantt + Text)
    """

    try:
        # -----------------------------
        # 1️⃣ Extract Inputs
        # -----------------------------
        description = payload.get("description", "").strip()
        features    = payload.get("features", [])
        timeline    = payload.get("timeline", 0)
        budget      = payload.get("budget", 0)

        # -----------------------------
        # 2️⃣ Validate Inputs
        # -----------------------------
        if not is_description_valid(description):
            return {
                "status": "error",
                "stage": "input_validation",
                "message": "Please provide a detailed project description (minimum 5 words)."
            }

        if not is_constraints_valid(timeline, budget):
            return {
                "status": "error",
                "stage": "constraint_validation",
                "message": "Timeline and budget must be greater than zero."
            }

        # -----------------------------
        # 3️⃣ Domain Identification (AI)
        # -----------------------------
        domain_result = predict_domain(description, features=features)

        if domain_result["domain"] == "Unknown":
            return {
                "status": "error",
                "stage": "domain_detection",
                "domain": domain_result,
                "message": "Unable to confidently determine project domain. Please add more details."
            }

        detected_domain = domain_result["domain"]

        # -----------------------------
        # 4️⃣ Risk Analysis (Rules Engine)
        # -----------------------------
        risks = analyze_risk(
            domain=detected_domain,
            features=features,
            timeline_weeks=timeline,
            budget_lakhs=budget
        )

        # -----------------------------
        # 5️⃣ Blueprint Generation
        # -----------------------------
        blueprint = generate_blueprint(
            domain=detected_domain,
            features=features
        )

        blueprint_image = generate_blueprint_image(blueprint, domain=detected_domain)

        # -----------------------------
        # 6️⃣ Roadmap Generation
        # -----------------------------
        roadmap = generate_roadmap(
            domain=detected_domain,
            features=features,
            timeline_weeks=timeline
        )

        roadmap_image = generate_roadmap_image(roadmap)
        roadmap_text  = format_roadmap_text(roadmap)

        # -----------------------------
        # 7️⃣ Final Response
        # -----------------------------
        return {
            "status": "success",

            "domain": domain_result,

            "risk": risks,

            "blueprint": blueprint,
            "blueprint_image": blueprint_image,

            "roadmap": roadmap,
            "roadmap_text": roadmap_text,
            "roadmap_image": roadmap_image
        }

    except Exception as e:
        import traceback
        return {
            "status": "error",
            "stage": "pipeline_failure",
            "message": str(e),
            "trace": traceback.format_exc()
        }
