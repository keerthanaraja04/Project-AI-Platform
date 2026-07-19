from app.risk_model.rules import DOMAIN_RISK_BASE, FEATURE_RISK


def analyze_risk(domain, features, timeline_weeks, budget_lakhs):
    """
    Rule-based + AI-explainable risk analysis
    """

    breakdown = {
        "domain_risk": 0.0,
        "feature_risk": [],
        "constraint_risk": []
    }

    # 1️⃣ Domain risk
    domain_risk = DOMAIN_RISK_BASE.get(domain, 0.5)
    risk = domain_risk
    breakdown["domain_risk"] = domain_risk

    # 2️⃣ Feature risk
    for f in features:
        f_risk = FEATURE_RISK.get(f.lower(), 0)
        if f_risk > 0:
            risk += f_risk
            breakdown["feature_risk"].append({
                "feature": f,
                "impact": f_risk
            })

    # 3️⃣ Timeline constraint
    if timeline_weeks < 8:
        risk += 0.15
        breakdown["constraint_risk"].append({
            "type": "timeline",
            "reason": "Aggressive schedule",
            "impact": 0.15
        })

    # 4️⃣ Budget constraint
    if budget_lakhs < 3:
        risk += 0.20
        breakdown["constraint_risk"].append({
            "type": "budget",
            "reason": "Low budget",
            "impact": 0.20
        })

    # Clamp risk
    risk = min(risk, 1.0)

    # Risk level
    if risk < 0.4:
        level = "LOW"
    elif risk < 0.7:
        level = "MEDIUM"
    else:
        level = "HIGH"

    # AI negotiation logic
    recommendations = []
    if level == "HIGH":
        if timeline_weeks < 10:
            recommendations.append("Extend project timeline by 2–4 weeks")
        if budget_lakhs < 5:
            recommendations.append("Increase budget for critical modules")
        if len(features) > 2:
            recommendations.append("Defer non-critical features to later sprints")

    return {
        "risk_score": round(risk, 2),
        "risk_level": level,
        "summary": f"{level} risk due to domain complexity and constraints",
        "breakdown": breakdown,
        "ai_recommendation": recommendations or ["Current constraints are acceptable"]
    }
