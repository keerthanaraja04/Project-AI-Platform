import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import os
import uuid
import math

OUTPUT_DIR = "generated"

# Color palette for phases
PHASE_COLORS = [
    "#4A90D9",  # Foundation - Blue
    "#27AE60",  # Phase 2 - Green
    "#E67E22",  # Phase 3 - Orange
    "#8E44AD",  # Phase 4 - Purple
    "#2C3E50",  # Stabilization - Dark
    "#16A085",  # Extra - Teal
]


def generate_roadmap_image(roadmap: dict):
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    filename = f"roadmap_{uuid.uuid4().hex}"
    filepath = os.path.join(OUTPUT_DIR, filename)

    sprints = roadmap.get("sprints", [])
    domain  = roadmap.get("domain", "Project")
    total_weeks = roadmap.get("total_weeks", 10)

    if not sprints:
        fig, ax = plt.subplots(figsize=(10, 4))
        ax.text(0.5, 0.5, "No roadmap data available", ha="center", va="center", fontsize=14)
        fig.savefig(filepath + ".png", dpi=220, bbox_inches="tight")
        plt.close(fig)
        return f"/generated/{filename}.png"

    # ─── Collect phases for color mapping ─────────────────────────────────────
    phases = []
    for sprint in sprints:
        goal = sprint.get("goal", "Phase")
        if goal not in phases:
            phases.append(goal)
    phase_color = {p: PHASE_COLORS[i % len(PHASE_COLORS)] for i, p in enumerate(phases)}

    n_sprints = len(sprints)
    fig_height = max(5, n_sprints * 0.75 + 2.5)
    fig, ax = plt.subplots(figsize=(14, fig_height))
    fig.patch.set_facecolor("#F7F9FC")
    ax.set_facecolor("#F7F9FC")

    y_positions = list(range(n_sprints))

    for idx, sprint in enumerate(sprints):
        s_num   = sprint["sprint"]
        start_w = sprint["start_week"]
        end_w   = sprint["end_week"]
        goal    = sprint.get("goal", "Phase")
        modules = sprint.get("modules", [])
        color   = phase_color.get(goal, "#555555")

        bar_left   = start_w - 1
        bar_width  = end_w - start_w + 1
        y          = n_sprints - 1 - idx

        # Bar
        ax.barh(
            y, bar_width, left=bar_left, height=0.55,
            color=color, edgecolor="white", linewidth=1.5,
            alpha=0.88
        )

        # Sprint label inside bar
        sprint_label = f"Sprint {s_num}"
        ax.text(
            bar_left + bar_width / 2, y, sprint_label,
            ha="center", va="center",
            fontsize=8.5, fontweight="bold", color="white"
        )

        # Modules text on right
        module_text = "  •  ".join(modules[:3])
        if len(modules) > 3:
            module_text += f"  +{len(modules) - 3} more"

        ax.text(
            end_w + 0.3, y, module_text,
            va="center", fontsize=8, color="#333333"
        )

    # ─── Y-axis labels (Goal/Phase) ───────────────────────────────────────────
    sprint_y_labels = [f"Sprint {s['sprint']} — {s.get('goal','')}" for s in reversed(sprints)]
    ax.set_yticks(y_positions)
    ax.set_yticklabels(sprint_y_labels, fontsize=9, color="#333333")

    # ─── X-axis ───────────────────────────────────────────────────────────────
    ax.set_xlim(0, total_weeks + math.ceil(total_weeks * 0.45))
    ax.set_ylim(-0.6, n_sprints - 0.4)
    ax.set_xlabel("Project Timeline (Weeks)", fontsize=11, color="#555555")
    ax.xaxis.set_major_locator(plt.MultipleLocator(2))
    ax.tick_params(axis="x", labelsize=9, colors="#555555")
    ax.tick_params(axis="y", length=0)
    ax.set_xticks(range(0, total_weeks + 1, 2))
    ax.set_xticklabels([f"W{w}" for w in range(0, total_weeks + 1, 2)], fontsize=8.5)

    # ─── Grid ─────────────────────────────────────────────────────────────────
    ax.grid(axis="x", linestyle="--", linewidth=0.6, alpha=0.5, color="#AAAAAA")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_visible(False)

    # ─── Title ───────────────────────────────────────────────────────────────
    ax.set_title(
        f"📅  {domain} Project Roadmap  ({total_weeks} Weeks)",
        fontsize=13, fontweight="bold", color="#1A1A2E", pad=14
    )

    # ─── Legend ───────────────────────────────────────────────────────────────
    legend_handles = [
        mpatches.Patch(facecolor=col, label=phase, edgecolor="white", linewidth=0.8)
        for phase, col in phase_color.items()
    ]
    ax.legend(
        handles=legend_handles,
        loc="lower right",
        fontsize=8.5,
        framealpha=0.85,
        edgecolor="#CCCCCC",
        ncol=math.ceil(len(legend_handles) / 3)
    )

    plt.tight_layout(pad=1.2)
    fig.savefig(filepath + ".png", dpi=220, bbox_inches="tight", facecolor=fig.get_facecolor())
    plt.close(fig)

    return f"/generated/{filename}.png"
