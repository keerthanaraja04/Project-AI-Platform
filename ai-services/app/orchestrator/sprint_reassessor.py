"""
Sprint Risk Reassessment AI Model
Triggered when an engineer marks a sprint as complete.
Uses Gemini 1.5 Flash for intelligent risk analysis. Falls back to rules engine.
"""

import os
import json

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")


REASSESSMENT_PROMPT = """You are a Senior Project Risk Analyst AI. An engineer has just marked a sprint as complete.
Analyze the sprint data and provide a structured risk assessment.

You MUST respond with ONLY a valid JSON object (no markdown, no code fences) in this exact format:
{{
  "severity": "LOW" | "MEDIUM" | "HIGH",
  "risks": ["risk 1", "risk 2", ...],
  "notes_for_engineers": ["actionable note 1", "actionable note 2", ...],
  "next_sprint_recommendations": ["recommendation 1", "recommendation 2", ...],
  "summary": "One-sentence overall assessment"
}}

Sprint data:
- Sprint Number: {sprint_num}
- Domain: {domain}
- Planned modules: {planned_modules}
- Completed modules: {completed_modules}
- Missed modules: {missed_modules}
- Completion rate: {completion_rate}%
- Timeline remaining: {timeline_remaining} weeks
- Budget remaining: ₹{budget_remaining}L
- Sprint duration (actual): {sprint_duration} weeks

Risk considerations:
- Missed modules may cascade into following sprints
- Budget burn rate vs remaining timeline
- Technical debt from incomplete modules
- Domain-specific risks for {domain} projects
- Team velocity indicators

Provide 2-4 specific, actionable risks and recommendations based on this data.
"""


def _rule_based_reassess(payload: dict) -> dict:
    """Rule-based risk assessment fallback."""
    completed = payload.get("completed_modules", [])
    planned = payload.get("planned_modules", [])
    domain = payload.get("domain", "Software")
    timeline_remaining = payload.get("timeline_remaining", 10)
    budget_remaining = payload.get("budget_remaining", 5.0)
    sprint_num = payload.get("sprint_num", 1)

    if not planned:
        planned = completed

    completion_rate = len(completed) / len(planned) * 100 if planned else 100
    missed = [m for m in planned if m not in completed]

    risks = []
    notes = []
    recommendations = []

    # Completion rate risk
    if completion_rate < 60:
        risks.append(f"🔴 Critical: Only {completion_rate:.0f}% of planned modules completed — high risk of cascading delays")
        notes.append(f"Immediately identify blockers that prevented completion of: {', '.join(missed[:3])}")
        severity = "HIGH"
    elif completion_rate < 85:
        risks.append(f"🟡 Moderate: {completion_rate:.0f}% completion rate — {len(missed)} module(s) deferred")
        notes.append(f"Deferred modules ({', '.join(missed[:2])}) must be prioritized in the next sprint")
        severity = "MEDIUM"
    else:
        risks.append(f"✅ Good completion rate: {completion_rate:.0f}% of planned scope delivered")
        severity = "LOW"

    # Timeline risk
    if timeline_remaining < 4:
        risks.append("⏰ Critical timeline pressure: fewer than 4 weeks remain")
        notes.append("Escalate to project manager immediately to reassess scope vs deadline")
        if severity != "HIGH":
            severity = "HIGH"
    elif timeline_remaining < 8:
        risks.append("⚠️ Timeline is tight: consider deferring non-critical features")
        notes.append("Review remaining sprint backlog and cut low-priority items")
        if severity == "LOW":
            severity = "MEDIUM"

    # Budget risk
    if budget_remaining < 1:
        risks.append("💸 Budget nearly exhausted — risk of project overrun")
        notes.append("Freeze scope immediately and present client with change request if needed")
        severity = "HIGH"
    elif budget_remaining < 2:
        risks.append("💰 Low budget buffer remaining — monitor burn rate closely")
        if severity == "LOW":
            severity = "MEDIUM"

    # Domain-specific risks
    domain_risks = {
        "FinTech": "Ensure all financial compliance modules are complete before going to QA",
        "Healthcare": "HIPAA-related modules cannot be deferred — verify security sprint items",
        "E-Commerce": "Payment integration and cart modules are critical path — do not defer",
        "SaaS": "Multi-tenancy and auth modules must be solid before adding features",
        "IoT": "Hardware integration testing often reveals late-stage bugs — allocate buffer time",
        "EdTech": "Content delivery and user progress tracking are core — validate them early",
    }
    if domain in domain_risks:
        risks.append(f"🏢 Domain alert: {domain_risks[domain]}")

    # Missed module escalation
    if missed:
        recommendations.append(
            f"Move missed module(s) ({', '.join(missed[:3])}) to the top of Sprint {sprint_num + 1} backlog"
        )
    recommendations.append(
        "Hold a 30-minute sprint retrospective to identify velocity bottlenecks"
    )
    if completion_rate < 80:
        recommendations.append("Consider adjusting sprint scope for the next sprint to prevent further slippage")
    recommendations.append(
        f"Update the project stakeholder dashboard to reflect Sprint {sprint_num} completion"
    )

    return {
        "severity": severity,
        "risks": risks,
        "notes_for_engineers": notes if notes else ["Sprint completed successfully — maintain momentum!"],
        "next_sprint_recommendations": recommendations,
        "summary": (
            f"Sprint {sprint_num} achieved {completion_rate:.0f}% completion. "
            f"Risk level: {severity}. "
            f"{'Immediate action needed on missed modules.' if missed else 'All planned modules delivered — good progress!'}"
        ),
        "completion_rate": round(completion_rate, 1),
        "missed_modules": missed,
    }


def _gemini_reassess(payload: dict) -> dict:
    """Use Gemini to generate intelligent risk assessment."""
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)

        completed = payload.get("completed_modules", [])
        planned = payload.get("planned_modules", [])
        domain = payload.get("domain", "Software")
        timeline_remaining = payload.get("timeline_remaining", 10)
        budget_remaining = payload.get("budget_remaining", 5.0)
        sprint_num = payload.get("sprint_num", 1)
        sprint_duration = payload.get("sprint_duration", 2)

        missed = [m for m in planned if m not in completed]
        completion_rate = len(completed) / len(planned) * 100 if planned else 100

        prompt = REASSESSMENT_PROMPT.format(
            sprint_num=sprint_num,
            domain=domain,
            planned_modules=", ".join(planned) if planned else "Not specified",
            completed_modules=", ".join(completed) if completed else "None",
            missed_modules=", ".join(missed) if missed else "None",
            completion_rate=f"{completion_rate:.1f}",
            timeline_remaining=timeline_remaining,
            budget_remaining=budget_remaining,
            sprint_duration=sprint_duration,
        )

        model = genai.GenerativeModel(model_name="gemini-1.5-flash")
        response = model.generate_content(prompt)
        raw = response.text.strip()

        # Strip markdown fences if present
        raw = raw.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip().rstrip("```").strip()

        result = json.loads(raw)
        result["completion_rate"] = round(completion_rate, 1)
        result["missed_modules"] = missed
        return result

    except Exception as e:
        # Fall back to rules if Gemini fails
        fallback = _rule_based_reassess(payload)
        fallback["_fallback_reason"] = str(e)
        return fallback


def reassess(payload: dict) -> dict:
    """
    Main entry point for sprint risk reassessment.
    
    Args:
        payload: {
            sprint_num: int,
            completed_modules: list[str],
            planned_modules: list[str],
            domain: str,
            timeline_remaining: int (weeks),
            budget_remaining: float (lakhs),
            sprint_duration: int (weeks, optional)
        }
    
    Returns: {
        severity: "LOW"|"MEDIUM"|"HIGH",
        risks: list[str],
        notes_for_engineers: list[str],
        next_sprint_recommendations: list[str],
        summary: str,
        completion_rate: float,
        missed_modules: list[str]
    }
    """
    if GEMINI_API_KEY:
        return _gemini_reassess(payload)
    else:
        return _rule_based_reassess(payload)
