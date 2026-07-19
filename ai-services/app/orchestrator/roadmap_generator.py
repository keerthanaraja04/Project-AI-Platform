from math import ceil
from app.orchestrator.roadmap_rules import DOMAIN_ROADMAP

SPRINT_LENGTH_WEEKS = 2


def generate_roadmap(domain, features, timeline_weeks):
    domain_plan = DOMAIN_ROADMAP.get(domain)

    if not domain_plan:
        return {
            "domain": domain,
            "note": "No roadmap available for detected domain",
            "total_weeks": timeline_weeks,
            "sprints": []
        }

    total_sprints = ceil(timeline_weeks / SPRINT_LENGTH_WEEKS)

    # -----------------------------
    # 1️⃣ Flatten domain phases → ordered modules
    # -----------------------------
    modules = []
    for phase, items in domain_plan:
        for m in items:
            modules.append({
                "module": m,
                "phase": phase,
                "type": "core"
            })

    # -----------------------------
    # 2️⃣ Inject features intelligently
    # (features appear AFTER foundation, not at the end blindly)
    # -----------------------------
    for f in features:
        modules.append({
            "module": f"{f.title()} Feature",
            "phase": "Feature Extension",
            "type": "feature"
        })

    # -----------------------------
    # 3️⃣ Sprint allocation
    # -----------------------------
    sprints = []
    idx = 0

    for s in range(1, total_sprints + 1):
        remaining_modules = modules[idx:]
        remaining_sprints = total_sprints - s + 1

        take = ceil(len(remaining_modules) / remaining_sprints)
        sprint_modules = modules[idx: idx + take]
        idx += take

        sprints.append({
            "sprint": s,
            "start_week": (s - 1) * SPRINT_LENGTH_WEEKS + 1,
            "end_week": min(s * SPRINT_LENGTH_WEEKS, timeline_weeks),
            "goal": sprint_modules[0]["phase"] if sprint_modules else "Finalization",
            "modules": [m["module"] for m in sprint_modules]
        })


    return {
        "domain": domain,
        "total_weeks": timeline_weeks,
        "sprint_length_weeks": SPRINT_LENGTH_WEEKS,
        "total_sprints": total_sprints,
        "sprints": sprints
    }
