def format_roadmap_text(roadmap):
    lines = []

    lines.append(f"📅 Project Domain: {roadmap['domain']}")
    lines.append(f"⏱ Total Duration: {roadmap['total_weeks']} weeks")
    lines.append(f"🔁 Sprint Length: {roadmap['sprint_length_weeks']} weeks\n")

    for sprint in roadmap["sprints"]:
        lines.append(
            f"🚀 Sprint {sprint['sprint']} "
            f"(Week {sprint['start_week']}–{sprint['end_week']})"
        )
        lines.append(f"Goal: {sprint['goal']}")

        for m in sprint["modules"]:
            lines.append(f"  • {m}")

        lines.append("")

    return "\n".join(lines)
