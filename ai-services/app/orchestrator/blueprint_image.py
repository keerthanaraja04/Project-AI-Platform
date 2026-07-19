"""
Blueprint Architecture Image Generator
Uses matplotlib (pure Python) instead of graphviz to avoid native binary dependencies.
"""
import os
import uuid
import matplotlib
matplotlib.use("Agg")  # Non-interactive backend (no display required)
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches

OUTPUT_DIR = "generated"

# Layer color palette (same visual identity as before)
LAYER_COLORS = {
    "user":        "#AED6F1",
    "frontend":    "#A9DFBF",
    "gateway":     "#F9E79F",
    "backend":     "#F8C471",
    "database":    "#F1948A",
    "integration": "#D2B4DE",
    "infra":       "#BFC9CA",
}


def _draw_box(ax, x, y, w, h, label, fill_color, edge_color="#555555", fontsize=8):
    """Draw a rounded rectangle node with a label."""
    box = mpatches.FancyBboxPatch(
        (x - w / 2, y - h / 2), w, h,
        boxstyle="round,pad=0.05",
        facecolor=fill_color,
        edgecolor=edge_color,
        linewidth=1.2,
        zorder=3,
    )
    ax.add_patch(box)
    ax.text(x, y, label, ha="center", va="center", fontsize=fontsize,
            fontfamily="monospace", zorder=4, multialignment="center")


def _draw_arrow(ax, from_xy, to_xy, label="", color="#555555"):
    """Draw an arrow between two points."""
    ax.annotate(
        "", xy=to_xy, xytext=from_xy,
        arrowprops=dict(arrowstyle="-|>", color=color, lw=1.2),
        zorder=2,
    )
    if label:
        mx = (from_xy[0] + to_xy[0]) / 2
        my = (from_xy[1] + to_xy[1]) / 2
        ax.text(mx + 0.05, my, label, fontsize=6, color="#666", zorder=5)


def generate_blueprint_image(blueprint: dict, domain: str = "System"):
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    filename = f"blueprint_{uuid.uuid4().hex}"
    filepath = os.path.join(OUTPUT_DIR, filename + ".png")

    fig_h = 14
    fig_w = 10
    fig, ax = plt.subplots(figsize=(fig_w, fig_h))
    ax.set_xlim(0, fig_w)
    ax.set_ylim(0, fig_h)
    ax.axis("off")
    fig.patch.set_facecolor("#FAFAFA")
    ax.set_facecolor("#FAFAFA")

    ax.set_title(f"System Architecture — {domain}", fontsize=13, fontweight="bold",
                 pad=12, color="#1a1a2e")

    layers = [
        ("Integrations" if not blueprint.get("integrations") else None, None),  # placeholder
    ]

    layer_defs = [
        ("Users / Clients",         LAYER_COLORS["user"],        ["Web Browser", "Mobile App"]),
        ("Frontend",                LAYER_COLORS["frontend"],    blueprint.get("frontend", ["React SPA"])),
        ("API Gateway",             LAYER_COLORS["gateway"],     ["API Gateway"]),
        ("Backend Services",        LAYER_COLORS["backend"],     blueprint.get("backend", ["FastAPI Service"])),
        ("Data Layer",              LAYER_COLORS["database"],    blueprint.get("database", ["PostgreSQL"])),
        ("External Integrations",   LAYER_COLORS["integration"], blueprint.get("integrations") or ["(None)"]),
        ("Infrastructure",          LAYER_COLORS["infra"],       blueprint.get("infrastructure") or ["Docker / K8s"]),
    ]

    node_h = 0.55
    node_w = 1.6
    n_layers = len(layer_defs)
    layer_height = fig_h / (n_layers + 0.3)

    layer_node_info = []  # list of (node_centers_list, y_center)

    for li, (lname, lcolor, items) in enumerate(layer_defs):
        y_center = fig_h - (li + 0.8) * layer_height

        # Background strip
        bg = mpatches.FancyBboxPatch(
            (0.25, y_center - layer_height * 0.42),
            fig_w - 0.5,
            layer_height * 0.85,
            boxstyle="round,pad=0.05",
            facecolor=lcolor + "55",
            edgecolor=lcolor,
            linewidth=1,
            zorder=1,
        )
        ax.add_patch(bg)

        # Layer label on far left
        ax.text(0.35, y_center, lname, fontsize=7.5, color="#333",
                va="center", fontweight="bold", zorder=2)

        # Truncate to max 5 items
        items_show = items[:5]
        n = len(items_show)
        xs = [fig_w * (i + 1.5) / (n + 1.5) for i in range(n)]

        node_centers = []
        for xi, item in zip(xs, items_show):
            trunc = (item[:20] + "…") if len(item) > 20 else item
            _draw_box(ax, xi, y_center, node_w, node_h, trunc, lcolor, fontsize=7)
            node_centers.append((xi, y_center))

        layer_node_info.append((node_centers, y_center))

    # Draw arrows between adjacent layers
    arrow_labels = ["HTTPS", "REST", "Route", "SQL", "API", "TCP"]
    for i in range(len(layer_node_info) - 1):
        top_nodes, top_y = layer_node_info[i]
        bot_nodes, bot_y = layer_node_info[i + 1]
        top_x = sum(n[0] for n in top_nodes) / len(top_nodes)
        bot_x = sum(n[0] for n in bot_nodes) / len(bot_nodes)
        lbl = arrow_labels[i] if i < len(arrow_labels) else ""
        _draw_arrow(
            ax,
            (top_x, top_y - node_h / 2 - 0.05),
            (bot_x, bot_y + node_h / 2 + 0.05),
            label=lbl,
        )

    plt.tight_layout()
    plt.savefig(filepath, dpi=150, bbox_inches="tight", facecolor="#FAFAFA")
    plt.close(fig)

    return f"/generated/{filename}.png"
