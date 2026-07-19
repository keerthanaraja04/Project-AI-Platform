"""
AI Chat Negotiation Engine
Uses Gemini 1.5 Flash to hold multi-turn negotiation conversations.
Falls back to rule-based responses when API key is unavailable.
"""

import os
import re
from typing import Optional

# In-memory session store: { session_id: [{"role": "user"|"model", "parts": [str]}] }
_sessions: dict[str, list[dict]] = {}

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
RULES_ONLY = os.environ.get("GEMINI_RULES_ONLY", "0") in ("1", "true", "True")

SYSTEM_PROMPT = """You are NegotiAI, a friendly and professional AI project advisor working for 'AI Project Platform Inc.', a leading software development agency.
Your job is to help customers choose the best project package (Budget, Balanced, Premium, or Custom) for their needs.

Company Context:
- We specialize in AI-driven full-stack development.
- Our team consists of 50+ senior engineers across India and the US.
- We have delivered 200+ successful projects in domains like FinTech, HealthTech, SaaS, and E-commerce.
- Our 'Budget' package is perfect for MVPs, 'Balanced' for growing businesses, and 'Premium' for enterprise-scale launches.
- We also offer 'Custom' plans where customers can pick exactly what they need.

Negotiation Guidelines:
- Negotiate fairly — aim to find a deal that works for BOTH the company AND the customer.
- Explain tradeoffs clearly (e.g., faster delivery might require a higher budget for more engineers).
- Suggest creative ways to reduce cost: defer non-core features to Phase 2, use standard UI libraries, or adopt managed services.
- Respond concisely in 2–4 sentences. Use emojis sparingly to keep it professional but warm.

If price is a concern, propose cost-saving strategies: MVP first, phase advanced features, or single-region deployment.
If the customer wants a tailored plan, propose a Custom package based on their specific feature list.
When the customer seems ready to commit, summarize the chosen package clearly and confirm.
Always be transparent about what's included and what's deferred.
"""


def _build_gemini_client():
    """Returns a Gemini GenerativeModel or None."""
    if RULES_ONLY or not GEMINI_API_KEY:
        return None
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        return genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            system_instruction=SYSTEM_PROMPT,
        )
    except Exception:
        return None


def _rule_based_response(message: str, context: dict) -> str:
    """Simple rule-based fallback when Gemini is unavailable."""
    msg_lower = message.lower()
    domain = context.get("domain", "Software")
    budget = context.get("customer_budget", "N/A")
    packages = context.get("packages", [])
    
    # Extract package details safely
    pkgs = {}
    try:
        for p in packages:
            pkgs[p['name'].lower()] = p
    except: pass

    # Package-specific direct handlers
    if any(w in msg_lower for w in ["budget", "mvp", "minimal", "basic", "starter"]):
        return (
            f"💰 The **Budget Package** is perfect for a fast launch. It focuses on core features to get your {domain} project "
            f"live in just 6-8 weeks for a lower upfront cost. We can always scale to 'Balanced' or 'Premium' later. "
            f"Shall I walk you through the MVP feature list?"
        )
    elif any(w in msg_lower for w in ["balanced", "middle", "moderate", "standard"]):
        return (
            f"⚖️ Our **Balanced Package** is the most popular choice for {domain} projects. It includes core and standard modules, "
            f"offering a solid product with enterprise-grade quality without the full 'Premium' price tag. "
            f"It's the perfect sweet spot for growing businesses!"
        )
    elif any(w in msg_lower for w in ["premium", "full", "everything", "complete", "all"]):
        return (
            f"🚀 The **Premium Package** is for those who want a market-ready, feature-complete {domain} platform from day one. "
            f"It includes all core, standard, and premium features with full QA and scalability. "
            f"Ideal if you're targeting a high-end market immediately."
        )
    elif any(w in msg_lower for w in ["custom", "tailor", "bespoke", "specific"]):
        return (
            f"🛠️ With a **Custom Package**, you pick exactly what you need for your {domain} project. "
            f"I can help you select features and I'll calculate a tailored timeline and budget estimate for you. "
            f"What are the top 3 must-have features for your platform?"
        )

    if any(w in msg_lower for w in ["expensive", "costly", "high", "reduce", "cheaper", "less", "price", "discount", "cost"]):
        return (
            f"💡 I understand budget is a key factor. For your {domain} project, we can lower costs by starting with a 'Budget' MVP "
            f"and deferring premium modules to Phase 2. This reduces upfront investment while proving market fit. Shall we look at the Budget plan?"
        )
    elif any(w in msg_lower for w in ["timeline", "fast", "quick", "rush", "sooner", "earlier", "how long", "time"]):
        return (
            f"⏱️ Speed to market is crucial! We can accelerate delivery by prioritizing core features in Sprints 1-2. "
            f"Our 'Budget' package is designed for a fast 6-8 week launch. Would you like to see a roadmap for that?"
        )
    elif any(w in msg_lower for w in ["feature", "include", "add", "need", "want", "require", "module"]):
        return (
            f"✅ Our packages are modular. The 'Balanced' plan includes core and standard features, while 'Premium' offers everything. "
            f"If you have a specific list of features for your {domain} platform, I can help you design a 'Custom' package. What are your must-haves?"
        )
    elif any(w in msg_lower for w in ["best", "choose", "recommend", "which one", "help me decide"]):
        return (
            f"⚖️ It depends on your goals! If you're testing the market, the 'Budget' MVP is best. For a solid, scalable product, 'Balanced' is our top pick. "
            f"If you're ready for enterprise-scale from day one, 'Premium' is the way to go. Which stage is your {domain} project at?"
        )
    elif any(w in msg_lower for w in ["who are you", "company", "context", "about", "team", "experience"]):
        return (
            f"🏢 We are 'AI Project Platform Inc.', a senior-led agency with 200+ successful deliveries. Our team of 50+ engineers "
            f"specializes in high-performance {domain} and AI applications. You're in safe hands!"
        )
    elif any(w in msg_lower for w in ["accept", "go", "take", "deal", "agreed", "ok", "yes", "confirm"]):
        return (
            f"🎉 Fantastic! I've noted your selection. Our team will reach out within 24 hours to kick off the "
            f"discovery phase for your {domain} project. We're excited to build this with you!"
        )
    elif "what" in msg_lower and ("can you" in msg_lower or "do" in msg_lower):
        return (
            f"🤖 I'm NegotiAI, your project advisor. I can compare our Budget, Balanced, and Premium packages, "
            f"propose Custom plans based on your features, and explain the tradeoffs between cost and speed. How can I help today?"
        )
    elif any(w in msg_lower for w in ["hi", "hello", "hey", "greetings"]):
        return (
            f"👋 Hello! I'm NegotiAI. I've analyzed your {domain} project requirements. "
            f"I'm ready to help you find the best balance between features, budget, and timeline. "
            f"Which package would you like to explore first: Budget, Balanced, or Premium?"
        )
    elif any(w in msg_lower for w in ["package", "offer", "plans", "options"]):
        return (
            f"� We offer four main tiers: 'Budget' (Fast MVP), 'Balanced' (Best Value), 'Premium' (Enterprise-Ready), "
            f"and 'Custom' (Tailored to you). Would you like me to dive into the details of any of these for your {domain} project?"
        )
    else:
        return (
            f"I'm here to help you navigate the best path for your {domain} project. We can discuss pricing, "
            f"timeline, or specific features to find the package that fits your goals. What's on your mind?"
        )


def chat(session_id: str, message: str, context: Optional[dict] = None) -> dict:
    """
    Process a chat message and return an AI response.
    
    Args:
        session_id: Unique identifier for this conversation
        message: The user's message
        context: Project context (domain, packages, budget, timeline)
    
    Returns:
        { "reply": str, "session_id": str, "turn": int }
    """
    if context is None:
        context = {}

    # Initialize session if new
    if session_id not in _sessions:
        _sessions[session_id] = []

    history = _sessions[session_id]

    # Inject context into first message
    context_preamble = ""
    if not history and context:
        domain = context.get("domain", "Software")
        budget = context.get("customer_budget", "?")
        timeline = context.get("customer_timeline", "?")
        packages = context.get("packages", [])
        pkg_summary = ""
        if packages:
            pkg_summary = " | ".join([
                f"{p['name']}: ₹{p.get('budget_lakhs','?')}L in {p.get('timeline_weeks','?')}w"
                for p in packages[:3]
            ])
        context_preamble = (
            f"[Context: Customer is inquiring about a {domain} project. "
            f"Budget: ₹{budget}L, Timeline: {timeline} weeks. "
            f"Available packages: {pkg_summary}] "
        ) if pkg_summary else (
            f"[Context: Customer is inquiring about a {domain} project. "
            f"Budget: ₹{budget}L, Timeline: {timeline} weeks.] "
        )

    full_message = context_preamble + message

    model = _build_gemini_client()

    if model:
        try:
            # Build Gemini history format
            gemini_history = [
                {"role": turn["role"], "parts": [turn["parts"][0]]}
                for turn in history
            ]
            chat_session = model.start_chat(history=gemini_history)
            response = chat_session.send_message(full_message)
            reply = response.text.strip()
        except Exception as e:
            reply = _rule_based_response(message, context)
    else:
        reply = _rule_based_response(message, context)

    # Store in history
    history.append({"role": "user", "parts": [full_message]})
    history.append({"role": "model", "parts": [reply]})
    _sessions[session_id] = history

    return {
        "reply": reply,
        "session_id": session_id,
        "turn": len(history) // 2,
    }


def clear_session(session_id: str):
    """Clear conversation history for a session."""
    _sessions.pop(session_id, None)
