from app.negotiator.tradeoff_rules import DOMAIN_TRADEOFFS
from app.risk_model.rules import DOMAIN_COST_DRIVERS
from app.orchestrator.blueprint_generator import generate_blueprint
import math


# ─── Domain-specific margin multipliers ───────────────────────────────────────
DOMAIN_MARGIN = {
    "FinTech": 1.25,
    "Healthcare": 1.20,
    "Cybersecurity": 1.30,
    "IoT & Smart Systems": 1.15,
    "Gaming": 1.10,
    "E-commerce": 1.0,
    "SaaS": 1.05,
    "Food Platform": 0.95,
    "Logistics": 1.05,
    "Real Estate": 1.0,
    "Social Media": 1.0,
    "Education": 0.90,
    "Travel & Hospitality": 1.0,
    "HR & Workforce": 0.95,
}


# ─── Feature complexity categories with weighted costs ────────────────────────
FEATURE_COMPLEXITY = {
    # Security & Compliance (high complexity)
    "kyc": 3.5, "aml": 3.0, "hipaa": 4.0, "compliance": 3.5, "fraud": 4.0,
    "encryption": 2.5, "2fa": 2.0, "zero trust": 4.5, "audit": 2.5,
    # AI/ML (high complexity)
    "ai": 4.0, "ml": 4.0, "model": 3.5, "inference": 3.5,
    "recommendation": 3.0, "nlp": 3.5, "computer vision": 4.5,
    "chatbot": 2.5, "prediction": 3.0,
    # Infrastructure (medium-high)
    "multitenant": 3.5, "multi-tenant": 3.5, "microservice": 3.0,
    "kubernetes": 2.5, "docker": 1.5, "ci/cd": 2.0, "cdn": 1.5,
    "load balancer": 2.0, "caching": 1.5, "redis": 1.5,
    # Real-time (medium-high)
    "real-time": 2.5, "realtime": 2.5, "websocket": 2.5,
    "live": 2.5, "streaming": 3.0, "video": 3.0,
    # Payment & Commerce (medium)
    "payment": 2.0, "checkout": 1.5, "razorpay": 1.5, "stripe": 1.5,
    "subscription": 2.0, "billing": 2.0, "invoice": 1.5,
    # Data & Analytics (medium)
    "analytics": 2.0, "report": 1.5, "dashboard": 1.5,
    "data pipeline": 3.0, "etl": 2.5, "warehouse": 2.0,
    # Communication
    "notification": 1.5, "push": 1.0, "email": 1.0, "sms": 1.0,
    # Maps & Location
    "map": 1.5, "geo": 1.5, "location": 1.5, "gps": 1.5,
    # Search & UX
    "search": 1.5, "filter": 1.0, "autocomplete": 1.5,
    # Auth
    "oauth": 2.0, "sso": 2.5, "auth": 1.5,
    # Admin & CMS
    "admin": 1.5, "panel": 1.0, "cms": 2.0,
    # Mobile
    "mobile": 2.0, "ios": 2.5, "android": 2.5, "react native": 3.0,
    # Integration
    "api": 1.5, "webhook": 1.0, "integration": 2.0, "third-party": 2.0,
}


def _estimate_feature_weeks(name: str) -> float:
    """Estimate weeks for a feature using multi-keyword matching."""
    n = name.lower()
    # Check all complexity keywords, take the highest match
    matches = [weeks for kw, weeks in FEATURE_COMPLEXITY.items() if kw in n]
    if matches:
        # Use highest complexity match + small additions for multiple matches
        return max(matches) + 0.3 * (len(matches) - 1)
    return 1.2  # default


def _urgency_multiplier(customer_timeline: int, recommended_timeline: int) -> float:
    """Apply rush pricing if customer wants faster delivery."""
    if customer_timeline >= recommended_timeline:
        return 1.0
    ratio = customer_timeline / max(recommended_timeline, 1)
    if ratio <= 0.5:
        return 1.35  # Very rushed — 35% premium
    elif ratio <= 0.7:
        return 1.20  # Rushed — 20% premium
    elif ratio <= 0.85:
        return 1.10  # Slightly tight — 10% premium
    return 1.0


def _team_size_for_features(feature_count: int, base_team: int) -> int:
    """Scale team recommendation based on feature count."""
    if feature_count <= 5:
        return base_team
    elif feature_count <= 10:
        return base_team + 1
    elif feature_count <= 15:
        return base_team + 2
    return base_team + 3


def negotiate(payload: dict) -> dict:
    """
    AI Negotiation Engine (Enhanced)
    
    Generates 4 negotiation packages with intelligent pricing:
    - Budget Package  : MVP with core features
    - Balanced Package: Core + standard, moderate timeline
    - Premium Package : All features, recommended path
    - Custom Package  : Based on user-specified features
    
    Improvements:
    - Domain-specific margin multipliers
    - Feature complexity weighting (40+ categories)
    - Timeline urgency pricing (rush multiplier)
    - Team size scaling based on feature count  
    - Smarter budget gap analysis with ranked savings
    """
    domain = payload.get("domain", "SaaS")
    features = payload.get("features", [])
    timeline = int(payload.get("timeline", 10))
    budget = float(payload.get("budget", 5))
    description = payload.get("description", "")

    rules = DOMAIN_TRADEOFFS.get(domain, DOMAIN_TRADEOFFS["SaaS"])
    cost_drivers = DOMAIN_COST_DRIVERS.get(domain, [])

    cost_per_week = rules["cost_per_week"]
    min_team = rules["min_team_size"]
    domain_mult = DOMAIN_MARGIN.get(domain, 1.0)

    core = rules["core_features"]
    standard = rules["standard_features"]
    premium = rules["premium_features"]

    # ─── Smart complexity & timeline calculation ───────────────────────────────
    all_features_count = len(core) + len(standard) + len(premium) + len(features)
    complexity_factor = 1.0 + (0.08 * max(0, len(features) - 3))  # scales with custom features

    # Feature-weighted complexity for more accurate estimation
    feature_weeks_sum = sum(_estimate_feature_weeks(f) for f in features) if features else 0
    base_module_weeks = len(core) * 1.0 + len(standard) * 1.3 + len(premium) * 1.6

    recommended_timeline = max(
        math.ceil((base_module_weeks + feature_weeks_sum) * 0.6 * complexity_factor),
        10
    )

    scaled_team = _team_size_for_features(all_features_count, min_team)
    team_factor = 1.0 + (scaled_team - 3) * 0.05

    recommended_budget = round(
        recommended_timeline * cost_per_week * team_factor * domain_mult,
        1
    )

    urgency = _urgency_multiplier(timeline, recommended_timeline)

    # ─── Budget Package ────────────────────────────────────────────────────────
    budget_pkg_timeline = max(timeline - 2, 6)
    budget_pkg_budget = round(budget_pkg_timeline * cost_per_week * 0.80 * domain_mult, 2)
    budget_pkg_features = core
    budget_savings = round(max(recommended_budget - budget_pkg_budget, 0), 2)

    budget_msg = (
        f"💰 **Budget Package** — Deliver in **{budget_pkg_timeline} weeks** "
        f"at **₹{budget_pkg_budget}L**. "
        f"Core features: {', '.join(core[:3])} and essentials. "
        f"Advanced modules like {', '.join(premium[:2])} deferred to Phase 2. "
        f"Best for: quick MVPs with room to grow."
    )

    # ─── Balanced Package ─────────────────────────────────────────────────────
    balanced_timeline = max(timeline, recommended_timeline - 2)
    balanced_budget = round(
        balanced_timeline * cost_per_week * 0.92 * team_factor * domain_mult * urgency,
        2
    )
    balanced_features = core + standard
    balanced_savings = round(max(recommended_budget - balanced_budget, 0), 2)

    balanced_msg = (
        f"⚖️ **Balanced Package** — Deliver in **{balanced_timeline} weeks** at "
        f"**₹{balanced_budget}L**. Core + standard: {', '.join(standard)}. "
        f"A {max(balanced_timeline - budget_pkg_timeline, 0)}-week extension for a "
        f"much more complete product. Premium features optional in Phase 2. "
        f"Best for: solid product without overspending."
    )

    # ─── Premium Package ──────────────────────────────────────────────────────
    premium_timeline = recommended_timeline
    premium_budget = round(recommended_budget * urgency, 2)
    premium_features = core + standard + premium
    premium_team = scaled_team

    premium_msg = (
        f"🚀 **Premium Package** — Full delivery in **{premium_timeline} weeks** at "
        f"**₹{premium_budget}L**. Everything: core, standard, and premium "
        f"({', '.join(premium)}). "
        f"Team of {premium_team}+ engineers with full QA. "
        f"{'⚡ Rush delivery pricing applied.' if urgency > 1.0 else ''} "
        f"Best for: complete, production-ready solution."
    )

    # ─── Custom Package (feature-by-feature) ──────────────────────────────────
    req_features = [f for f in features if isinstance(f, str)]
    bp = generate_blueprint(domain, req_features)
    tools_full_stack = [
        *[f"Frontend: {x}" for x in bp.get("frontend", [])],
        *[f"Backend: {x}" for x in bp.get("backend", [])],
        *[f"Database: {x}" for x in bp.get("database", [])],
        *[f"Integrations: {x}" for x in bp.get("integrations", [])],
        *[f"Infrastructure: {x}" for x in bp.get("infrastructure", [])],
    ]

    base_weeks = 5.0
    line_items = []
    for f in req_features:
        w = _estimate_feature_weeks(f)
        cost = round(w * cost_per_week * team_factor * domain_mult, 2)
        line_items.append({"feature": f, "weeks": w, "cost_lakhs": cost})

    custom_timeline = max(int(base_weeks + sum(li["weeks"] for li in line_items)), 6)
    custom_budget = round(
        custom_timeline * cost_per_week * team_factor * domain_mult * urgency,
        2
    )
    custom_msg = (
        f"🛠️ **Custom Package** — Tailored to your features "
        f"({', '.join(req_features[:5])}{'…' if len(req_features) > 5 else ''}). "
        f"Estimated **{custom_timeline} weeks** for **₹{custom_budget}L**. "
        f"{'⚡ Rush pricing applied.' if urgency > 1.0 else ''} "
        f"We prioritize essentials first, with advanced modules phased next."
    )

    # ─── Performance Trade-offs (ranked by savings) ───────────────────────────
    performance_tradeoffs = []
    budget_gap = recommended_budget - budget
    gap_pct = round(budget_gap / max(recommended_budget, 1) * 100, 1) if budget_gap > 0 else 0

    if budget_gap > 0:
        tradeoffs = [
            ("🎨 Use component libraries over custom UI", "1–2 weeks", 0.15),
            ("⚙️ Scope Phase 1 to core & standard only", "20–30%", 0.30),
            ("☁️ Single-region deployment first", "15–20% infra", 0.18),
            ("🗄️ Managed DB (RDS/Firestore) vs self-hosted", "10–15%", 0.12),
            ("🔧 Defer analytics to Phase 2", "10–15%", 0.12),
            ("📱 Start with web-only, add mobile later", "2–3 weeks", 0.20),
            ("🔒 Basic auth first, SSO/OAuth in Phase 2", "1–2 weeks", 0.10),
        ]
        fl = [f.lower() for f in features]
        if any(k in fl for k in ["ai", "ml", "model"]):
            tradeoffs.append(("🤖 Use pre-trained AI APIs before custom models", "3–4 weeks", 0.25))
        if any(k in fl for k in ["video", "streaming", "live"]):
            tradeoffs.append(("📹 Use third-party video (Agora/Twilio) vs custom", "2–3 weeks", 0.15))

        # Sort by savings potential
        tradeoffs.sort(key=lambda t: t[2], reverse=True)
        performance_tradeoffs = [
            f"{t[0]} → saves ~{t[1]} (up to ₹{round(recommended_budget * t[2], 1)}L)"
            for t in tradeoffs
        ]

    # ─── Summary & Recommendation ─────────────────────────────────────────────
    negotiation_summary = (
        f"Your {domain} project has {len(cost_drivers)} key cost drivers: "
        f"{', '.join(cost_drivers[:3])}. "
        f"{'⚡ Timeline is tight — rush pricing may apply. ' if urgency > 1.0 else ''}"
        f"Recommended team size: {scaled_team} engineers. "
        f"{'Your budget covers the Balanced Package well.' if budget >= balanced_budget else 'We recommend starting with the Budget Package and expanding later.' if budget < budget_pkg_budget else 'The Balanced Package offers the best value.'}"
    )

    if gap_pct > 0:
        negotiation_summary += (
            f" Budget gap: ₹{round(budget_gap, 1)}L ({gap_pct}% below recommended). "
            f"See tradeoffs below to reduce costs."
        )

    recommendation = "Premium"
    if budget < budget_pkg_budget:
        recommendation = "Budget"
    elif budget < balanced_budget:
        recommendation = "Budget"
    elif budget < premium_budget:
        recommendation = "Balanced"

    return {
        "status": "negotiation_ready",
        "domain": domain,
        "customer_budget": budget,
        "customer_timeline": timeline,
        "negotiation_summary": negotiation_summary,
        "cost_drivers": cost_drivers,
        "recommended_team_size": scaled_team,
        "urgency_multiplier": urgency,
        "budget_gap_pct": gap_pct,
        "packages": [
            {
                "name": "Budget",
                "icon": "💰",
                "timeline_weeks": budget_pkg_timeline,
                "budget_lakhs": budget_pkg_budget,
                "features_included": budget_pkg_features,
                "features_deferred": standard + premium,
                "savings_vs_premium": budget_savings,
                "message": budget_msg,
                "tag": "MVP · Fastest · Lowest Cost"
            },
            {
                "name": "Balanced",
                "icon": "⚖️",
                "timeline_weeks": balanced_timeline,
                "budget_lakhs": balanced_budget,
                "features_included": balanced_features,
                "features_deferred": premium,
                "savings_vs_premium": balanced_savings,
                "message": balanced_msg,
                "tag": "Recommended · Best Value"
            },
            {
                "name": "Premium",
                "icon": "🚀",
                "timeline_weeks": premium_timeline,
                "budget_lakhs": premium_budget,
                "features_included": premium_features,
                "features_deferred": [],
                "savings_vs_premium": 0,
                "message": premium_msg,
                "tag": "Full Featured · Production Ready"
            },
            {
                "name": "Custom",
                "icon": "🛠️",
                "timeline_weeks": custom_timeline,
                "budget_lakhs": custom_budget,
                "features_included": req_features or core,
                "features_deferred": [],
                "savings_vs_premium": round(max(premium_budget - custom_budget, 0), 1),
                "message": custom_msg,
                "tag": "Tailored · Feature-Based",
                "details": {
                    "tools_full_stack": tools_full_stack,
                    "base_weeks": base_weeks,
                    "line_items": line_items,
                    "total_weeks": custom_timeline,
                    "total_budget_lakhs": custom_budget,
                }
            },
        ],
        "performance_tradeoffs": performance_tradeoffs,
        "recommendation": recommendation
    }
