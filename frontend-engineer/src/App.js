import { useState, useCallback, useEffect, useRef, useMemo } from "react";


const BACKEND = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";

/* ─── Global CSS ────────────────────────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; background: #060614; font-family: 'Inter', sans-serif; color: #e8e8f0; }
  
  /* ── Keyframes ─────────────────────────────── */
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeIn { from { opacity:0;transform:translateY(10px); } to { opacity:1;transform:translateY(0); } }
  @keyframes fadeUp  { from { opacity:0; transform:translateY(28px); } to { opacity:1; transform:translateY(0); } }
  @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @keyframes float { 0%,100%{transform:translateY(0);} 50%{transform:translateY(-10px);} }
  @keyframes shimmer { 0% { background-position: -600px 0 } 100% { background-position: 600px 0 } }
  @keyframes dropIn { from { opacity: 0; transform: translateY(-10px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes riskSlide { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }

  /* ── Utility Classes ───────────────────────── */
  .fade-in { animation: fadeIn 0.4s ease-out; }
  .fade-up { animation: fadeUp 0.6s cubic-bezier(0.2, 1, 0.2, 1) both; }
  .scale-in { animation: scaleIn 0.5s cubic-bezier(0.2, 1, 0.2, 1) both; }
  .risk-panel { animation: riskSlide 0.35s ease; }
  
  .btn-hover { transition: all 0.3s cubic-bezier(0.2, 1, 0.2, 1); }
  .btn-hover:hover { opacity:0.9; transform:translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.4); }
  .btn-hover:active { transform: translateY(0); }
  
  .card-hover { transition: all 0.4s cubic-bezier(0.2, 1, 0.2, 1); }
  .card-hover:hover { transform: translateY(-8px); box-shadow: 0 24px 48px rgba(0,0,0,0.5); border-color: rgba(255,255,255,0.2) !important; }

  /* ── Responsive Utils ──────────────────────── */
  @media (max-width: 768px) {
    .hide-mobile { display: none !important; }
    .hide-desktop { display: block !important; }
    .full-mobile { width: 100% !important; max-width: 100% !important; margin: 0 !important; }
    .p-sm-mobile { padding: 16px !important; }
    .flex-col-mobile { flex-direction: column !important; }
    .grid-1-mobile { grid-template-columns: 1fr !important; }
  }
  @media (min-width: 769px) {
    .hide-desktop { display: none !important; }
  }

  ::-webkit-scrollbar { width:6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
`;

/* ─── Design Tokens ─────────────────────────────────────────────────────────── */
const C = {
    bg: "#060614",
    surface: "rgba(255,255,255,0.04)",
    surfaceAlt: "rgba(255,255,255,0.07)",
    border: "rgba(255,255,255,0.08)",
    purple: "#7c3aed",
    purpleLight: "#a78bfa",
    blue: "#2563eb",
    blueLight: "#60a5fa",
    green: "#10b981",
    yellow: "#f59e0b",
    red: "#ef4444",
    orange: "#f97316",
    text: "#e8e8f0",
    muted: "#94a3b8",
    dimmed: "#64748b",
};

/* ─── Gradient helpers ───────────────────────────────────────────────────────── */
const GRAD = {
    primary: `linear-gradient(135deg, #7c3aed, #2563eb)`,
    accent:  `linear-gradient(135deg, #a78bfa, #60a5fa)`,
    success: `linear-gradient(135deg, #10b981, #34d399)`,
    warm:    `linear-gradient(135deg, #f59e0b, #ef4444)`,
};

/* ─── Style helpers ─────────────────────────────────────────────────────────── */
const S = {
    card: {
        background: C.surface,
        border: `1px solid ${C.border}`,
        borderRadius: 16,
        padding: "22px 26px",
        marginBottom: 18,
        backdropFilter: "blur(16px)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.3)",
    },
    input: {
        width: "100%",
        padding: "11px 14px",
        background: "rgba(255,255,255,0.06)",
        border: `1px solid ${C.border}`,
        borderRadius: 10,
        color: C.text,
        fontSize: 14,
        outline: "none",
        fontFamily: "Inter,sans-serif",
        boxSizing: "border-box",
    },
    label: { fontSize: "0.8rem", color: C.muted, marginBottom: 6, display: "block", fontWeight: 500 },
    btn: {
        padding: "10px 24px",
        background: `linear-gradient(90deg,${C.purple},${C.blue})`,
        border: "none",
        borderRadius: 10,
        color: "#fff",
        fontWeight: 700,
        fontSize: 14,
        cursor: "pointer",
        fontFamily: "Inter,sans-serif",
        boxShadow: `0 4px 16px rgba(124,58,237,0.3)`,
    },
    btnSm: {
        padding: "7px 16px",
        background: "rgba(255,255,255,0.07)",
        border: `1px solid ${C.border}`,
        borderRadius: 8,
        color: C.muted,
        fontWeight: 600,
        fontSize: 12,
        cursor: "pointer",
        fontFamily: "Inter,sans-serif",
    },
    spinner: {
        display: "inline-block",
        width: 16,
        height: 16,
        border: "2px solid rgba(255,255,255,0.2)",
        borderTop: "2px solid #fff",
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
        verticalAlign: "middle",
        marginRight: 8,
    },
    badge: (level) => ({
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "3px 11px",
        borderRadius: 999,
        fontWeight: 700,
        fontSize: 11,
        background:
            level === "HIGH" ? "rgba(239,68,68,0.15)"
                : level === "MEDIUM" ? "rgba(245,158,11,0.15)"
                    : "rgba(16,185,129,0.15)",
        color: level === "HIGH" ? C.red : level === "MEDIUM" ? C.yellow : C.green,
        border: `1px solid ${level === "HIGH" ? C.red : level === "MEDIUM" ? C.yellow : C.green}44`,
    }),
};

function Spinner() { return <span style={S.spinner} />; }

function Card({ title, icon, children, style }) {
    return (
        <div style={{ ...S.card, ...style }}>
            {title && (
                <p style={{ margin: "0 0 16px", fontSize: "0.75rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em", display: "flex", alignItems: "center", gap: 6 }}>
                    {icon && <span>{icon}</span>}{title}
                </p>
            )}
            {children}
        </div>
    );
}

/* ─── Status Config ─────────────────────────────────────────────────────────── */
const STATUS_META = {
    pending: { label: "Pending", color: C.dimmed, bg: "rgba(255,255,255,0.06)", icon: "⏸️" },
    in_progress: { label: "In Progress", color: C.blue, bg: "rgba(37,99,235,0.12)", icon: "🔄" },
    completed: { label: "Completed", color: C.green, bg: "rgba(16,185,129,0.12)", icon: "✅" },
};

/* ─── Risk Area Component ───────────────────────────────────────────────────── */
function RiskPanel({ sprint }) {
    const [open, setOpen] = useState(true);
    if (!sprint.risk_severity) return null;

    const sev = sprint.risk_severity;
    const sevColor = sev === "HIGH" ? C.red : sev === "MEDIUM" ? C.yellow : C.green;
    const sevBg = sev === "HIGH" ? "rgba(239,68,68,0.08)" : sev === "MEDIUM" ? "rgba(245,158,11,0.08)" : "rgba(16,185,129,0.08)";

    return (
        <div className="risk-panel" style={{ marginTop: 14, borderRadius: 12, border: `1px solid ${sevColor}22`, background: sevBg, overflow: "hidden" }}>
            <div
                onClick={() => setOpen(o => !o)}
                style={{ padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 15 }}>{sev === "HIGH" ? "🚨" : sev === "MEDIUM" ? "⚠️" : "✅"}</span>
                    <strong style={{ color: sevColor, fontSize: 13 }}>AI Risk Assessment — {sev} RISK</strong>
                    {sprint.completion_rate != null && (
                        <span style={{ fontSize: 11, color: C.muted, background: "rgba(255,255,255,0.06)", padding: "2px 8px", borderRadius: 999 }}>
                            {sprint.completion_rate}% complete
                        </span>
                    )}
                </div>
                <span style={{ color: C.muted, fontSize: 12 }}>{open ? "▲" : "▼"} {open ? "Hide" : "Show"}</span>
            </div>

            {open && (
                <div style={{ padding: "0 14px 14px", fontSize: 13 }}>
                    {sprint.risk_summary && (
                        <p style={{ margin: "0 0 12px", color: C.muted, fontStyle: "italic", lineHeight: 1.6 }}>
                            {sprint.risk_summary}
                        </p>
                    )}

                    {sprint.risk_notes?.length > 0 && (
                        <div style={{ marginBottom: 12 }}>
                            <p style={{ margin: "0 0 6px", fontWeight: 700, color: C.text, fontSize: 12 }}>🎯 Identified Risks</p>
                            {sprint.risk_notes.map((r, i) => (
                                <div key={i} style={{ marginBottom: 5, display: "flex", gap: 8 }}>
                                    <span style={{ color: sevColor, flexShrink: 0 }}>•</span>
                                    <span style={{ color: C.muted, lineHeight: 1.5 }}>{r}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {sprint.engineer_notes?.length > 0 && (
                        <div style={{ marginBottom: 12, padding: "10px 12px", borderRadius: 8, background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}` }}>
                            <p style={{ margin: "0 0 6px", fontWeight: 700, color: "#a78bfa", fontSize: 12 }}>📝 Notes for Engineers</p>
                            {sprint.engineer_notes.map((n, i) => (
                                <div key={i} style={{ marginBottom: 4, color: C.text, display: "flex", gap: 8 }}>
                                    <span style={{ color: "#a78bfa", flexShrink: 0 }}>→</span>
                                    <span style={{ lineHeight: 1.5 }}>{n}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {sprint.recommendations?.length > 0 && (
                        <div>
                            <p style={{ margin: "0 0 6px", fontWeight: 700, color: C.green, fontSize: 12 }}>💡 Next Sprint Recommendations</p>
                            {sprint.recommendations.map((r, i) => (
                                <div key={i} style={{ marginBottom: 4, color: C.muted, display: "flex", gap: 8 }}>
                                    <span style={{ color: C.green, flexShrink: 0 }}>✦</span>
                                    <span style={{ lineHeight: 1.5 }}>{r}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

/* ─── Comments Section ──────────────────────────────────────────────────────── */
function CommentsSection({ sprintId, token, user }) {
    const [comments, setComments] = useState([]);
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [editText, setEditText] = useState("");
    const authHeader = useMemo(() => ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" }), [token]);

    const load = useCallback(async () => {
        if (!sprintId || !token) return;
        try {
            const res = await fetch(`${BACKEND}/comments/${sprintId}`, { headers: authHeader });
            const d = await res.json();
            setComments(d.comments || []);
        } catch { }
    }, [sprintId, token]);

    useEffect(() => { if (expanded) load(); }, [expanded, load]);

    const postComment = async () => {
        if (!text.trim() || loading) return;
        setLoading(true);
        try {
            const res = await fetch(`${BACKEND}/comments/${sprintId}`, {
                method: "POST",
                headers: authHeader,
                body: JSON.stringify({ text }),
            });
            if (res.ok) {
                setText("");
                load();
            }
        } catch { }
        finally { setLoading(false); }
    };

    const updateComment = async (id) => {
        if (!editText.trim()) return;
        try {
            const res = await fetch(`${BACKEND}/comments/${id}`, {
                method: "PUT",
                headers: authHeader,
                body: JSON.stringify({ text: editText }),
            });
            if (res.ok) {
                setEditingId(null);
                setEditText("");
                load();
            }
        } catch { }
    };

    const deleteComment = async (id) => {
        if (!window.confirm("Delete this comment?")) return;
        try {
            const res = await fetch(`${BACKEND}/comments/${id}`, {
                method: "DELETE",
                headers: authHeader
            });
            if (res.ok) load();
        } catch { }
    };

    if (!expanded) {
        return (
            <button onClick={() => setExpanded(true)} style={{ ...S.btnSm, marginTop: 12, background: "rgba(255,255,255,0.03)", borderColor: C.border, color: C.muted }}>
                💬 {comments.length > 0 ? `${comments.length} Comments` : "Add Comment"}
            </button>
        );
    }

    return (
        <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: C.dimmed, textTransform: "uppercase" }}>Collaboration Thread</span>
                <button onClick={() => setExpanded(false)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 11 }}>Hide</button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 200, overflowY: "auto", marginBottom: 14, paddingRight: 4 }}>
                {comments.length === 0 ? (
                    <p style={{ fontSize: 11, color: C.dimmed, textAlign: "center", margin: "10px 0" }}>No comments yet. Start the discussion!</p>
                ) : (
                    comments.map(c => (
                        <div key={c.id} style={{ background: "rgba(255,255,255,0.03)", padding: "10px 12px", borderRadius: 10, border: `1px solid ${C.border}` }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                                <strong style={{ fontSize: 11, color: c.user_id === user?.id ? "#a78bfa" : C.text }}>{c.user_name}</strong>
                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <span style={{ fontSize: 9, color: C.dimmed }}>{new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    {c.user_id === user?.id && (
                                        <div style={{ display: "flex", gap: 4 }}>
                                            <button onClick={() => { setEditingId(c.id); setEditText(c.text); }} style={{ background: "none", border: "none", color: C.purpleLight, cursor: "pointer", fontSize: 10 }}>✎</button>
                                            <button onClick={() => deleteComment(c.id)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontSize: 10 }}>✕</button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            {editingId === c.id ? (
                                <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                                    <input value={editText} onChange={e => setEditText(e.target.value)} style={{ ...S.input, height: 28, fontSize: 11, padding: "4px 8px" }} />
                                    <button onClick={() => updateComment(c.id)} style={{ ...S.btnSm, height: 28, background: C.green, color: "#fff", border: "none", fontSize: 10 }}>Save</button>
                                    <button onClick={() => setEditingId(null)} style={{ ...S.btnSm, height: 28, background: "transparent", color: C.muted, fontSize: 10 }}>Cancel</button>
                                </div>
                            ) : (
                                <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.4 }}>{c.text}</div>
                            )}
                        </div>
                    ))
                )}
            </div>

            <div style={{ display: "flex", gap: 8 }}>
                <input
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && postComment()}
                    placeholder="Type a message..."
                    style={{ ...S.input, flex: 1, padding: "8px 12px", fontSize: 12, height: 36 }}
                />
                <button className="btn-hover" onClick={postComment} disabled={loading || !text.trim()} style={{ ...S.btn, width: 40, height: 36, padding: 0, background: GRAD.primary }}>
                    {loading ? "..." : "➔"}
                </button>
            </div>
        </div>
    );
}

/* ─── Sprint Card ───────────────────────────────────────────────────────────── */
function SprintCard({ sprint, projectId, domain, timelineRemaining, budgetRemaining, token, user, onUpdate }) {
    const [status, setStatus] = useState(sprint.status);
    const [completedMods, setCompleted] = useState(sprint.modules || []);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState("");
    const [showModPicker, setShowModPicker] = useState(false);
    const authHeader = useMemo(() => ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" }), [token]);
    const meta = STATUS_META[status] || STATUS_META.pending;

    const updateStatus = async (newStatus) => {
        if (!projectId || isNaN(Number(projectId))) {
            setError("Cannot update: Project ID is invalid");
            return;
        }
        setUpdating(true); setError("");
        try {
            const res = await fetch(`${BACKEND}/sprints/${projectId}/${sprint.sprint_num}/status`, {
                method: "PUT",
                headers: authHeader,
                body: JSON.stringify({
                    status: newStatus,
                    completed_modules: completedMods,
                    domain,
                    timeline_remaining: timelineRemaining,
                    budget_remaining: budgetRemaining,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Failed to update");
            setStatus(newStatus);
            onUpdate();
        } catch (e) { setError(e.message); }
        finally { setUpdating(false); }
    };

    const toggleModule = (mod) => {
        setCompleted(prev =>
            prev.includes(mod) ? prev.filter(m => m !== mod) : [...prev, mod]
        );
    };

    const statusOrder = ["pending", "in_progress", "completed"];
    const nextStatus = statusOrder[statusOrder.indexOf(status) + 1];

    return (
        <div className="card-hover fade-in" style={{
            borderLeft: `4px solid ${meta.color}`,
            background: status === "completed" ? "rgba(16,185,129,0.05)" : status === "in_progress" ? "rgba(37,99,235,0.05)" : C.surface,
            border: `1px solid ${status === "completed" ? C.green + "33" : status === "in_progress" ? C.blue + "33" : C.border}`,
            borderLeftWidth: 4,
            borderLeftColor: meta.color,
            borderLeftStyle: "solid",
            borderRadius: 14,
            padding: "18px 20px",
            marginBottom: 14,
        }}>
            {/* Header row */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
                <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <span style={{ fontWeight: 800, fontSize: "1rem", color: "#c4b5fd" }}>Sprint {sprint.sprint_num}</span>
                        {sprint.goal && <span style={{ fontSize: 12, color: C.muted }}>— {sprint.goal}</span>}
                    </div>
                    <span style={{ fontSize: 12, color: C.dimmed }}>Weeks {sprint.start_week}–{sprint.end_week}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    {sprint.risk_severity && <span style={S.badge(sprint.risk_severity)}>{sprint.risk_severity} RISK</span>}
                    <span style={{ padding: "5px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700, background: meta.bg, color: meta.color, display: "flex", alignItems: "center", gap: 5 }}>
                        {meta.icon} {meta.label}
                    </span>
                </div>
            </div>

            {/* Modules */}
            <div style={{ marginBottom: 12 }}>
                <p style={{ margin: "0 0 6px", fontSize: 11, color: C.muted, fontWeight: 600 }}>MODULES</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {sprint.modules?.map((m, i) => (
                        <span key={i} style={{
                            padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 500,
                            background: status === "completed"
                                ? (sprint.status === "completed" ? "rgba(16,185,129,0.12)" : completedMods.includes(m) ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.1)")
                                : "rgba(255,255,255,0.07)",
                            color: status === "completed"
                                ? (sprint.status === "completed" ? C.green : completedMods.includes(m) ? C.green : C.red)
                                : C.muted,
                            border: `1px solid ${status === "completed" ? (completedMods.includes(m) ? C.green : C.red) + "44" : C.border}`,
                            cursor: status !== "completed" ? "pointer" : "default",
                        }} onClick={() => status !== "completed" && setShowModPicker(true)}>
                            {status !== "completed" ? m : (sprint.status === "completed" || completedMods.includes(m)) ? `✓ ${m}` : `✗ ${m}`}
                        </span>
                    ))}
                </div>
            </div>

            {/* Module Completion Picker */}
            {showModPicker && status !== "completed" && (
                <div style={{ marginBottom: 12, padding: "12px 14px", borderRadius: 10, background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}` }}>
                    <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: C.text }}>
                        ✅ Select completed modules before marking done:
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {sprint.modules?.map((m, i) => (
                            <span key={i} onClick={() => toggleModule(m)} style={{
                                padding: "4px 12px", borderRadius: 999, fontSize: 12, fontWeight: 600, cursor: "pointer",
                                background: completedMods.includes(m) ? "rgba(16,185,129,0.18)" : "rgba(255,255,255,0.06)",
                                color: completedMods.includes(m) ? C.green : C.muted,
                                border: `1px solid ${completedMods.includes(m) ? C.green + "44" : C.border}`,
                            }}>
                                {completedMods.includes(m) ? "✓ " : ""}{m}
                            </span>
                        ))}
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                        <button onClick={() => setCompleted(sprint.modules || [])} style={{ ...S.btnSm, color: C.green }}>Select All</button>
                        <button onClick={() => setCompleted([])} style={{ ...S.btnSm, color: C.red }}>Clear All</button>
                        <button onClick={() => setShowModPicker(false)} style={S.btnSm}>Done</button>
                    </div>
                </div>
            )}

            {/* Actions */}
            {error && <div style={{ marginBottom: 8, fontSize: 12, color: C.red }}>❌ {error}</div>}

            {status !== "completed" && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                    {status === "pending" && (
                        <button className="btn-hover" onClick={() => updateStatus("in_progress")} disabled={updating} style={{ ...S.btn, padding: "8px 18px", fontSize: 13, opacity: updating ? 0.6 : 1 }}>
                            {updating ? <><Spinner />Starting...</> : "🔄 Start Sprint"}
                        </button>
                    )}
                    {status === "in_progress" && (
                        <>
                            {!showModPicker && (
                                <button className="btn-hover" onClick={() => setShowModPicker(true)} style={{ ...S.btnSm, borderColor: "rgba(167,139,250,0.3)", color: "#c4b5fd" }}>
                                    📋 Select Completed Modules
                                </button>
                            )}
                            <button className="btn-hover" onClick={() => updateStatus("completed")} disabled={updating} style={{ ...S.btn, padding: "8px 18px", fontSize: 13, background: `linear-gradient(90deg,${C.green},#059669)`, opacity: updating ? 0.6 : 1 }}>
                                {updating ? <><Spinner />Completing & Assessing...</> : "✅ Mark Complete + AI Assess"}
                            </button>
                        </>
                    )}
                </div>
            )}

            {updating && (
                <div style={{ marginTop: 10, fontSize: 12, color: "#a78bfa", display: "flex", alignItems: "center", gap: 6 }}>
                    <Spinner />
                    {status === "in_progress" ? "Running Gemini AI risk assessment…" : "Updating sprint status…"}
                </div>
            )}

            {/* AI Risk Panel */}
            {sprint.status === "completed" && sprint.risk_severity && (
                <RiskPanel sprint={sprint} />
            )}

            {/* Comments Section */}
            <CommentsSection sprintId={sprint.id} token={token} user={user} />
        </div>
    );
}

/* ─── Progress Ring ─────────────────────────────────────────────────────────── */
function ProgressRing({ pct, size = 100, stroke = 10 }) {
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ - (pct / 100) * circ;
    const col = pct >= 75 ? C.green : pct >= 40 ? C.blue : C.yellow;
    return (
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth={stroke}
                strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 0.8s ease, stroke 0.4s ease" }} />
        </svg>
    );
}

/* ─── Settings Modal ────────────────────────────────────────────────────────── */
function SettingsModal({ user, onClose }) {
    const [activeTab, setActiveTab] = useState("profile");
    return (
        <div className="fade-in" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div className="scale-in" style={{ ...S.card, width: "100%", maxWidth: 640, padding: 0, overflow: "hidden", display: "flex", height: 480, background: "#0a0a20" }}>
                <div style={{ width: 180, background: "rgba(255,255,255,0.02)", borderRight: `1px solid ${C.border}`, padding: "24px 12px" }}>
                    <div style={{ fontWeight: 900, fontSize: "1rem", color: C.purpleLight, marginBottom: 20, paddingLeft: 12 }}>Settings</div>
                    {["profile", "work", "security"].map(t => (
                        <button key={t} onClick={() => setActiveTab(t)} style={{
                            width: "100%", padding: "12px 16px", borderRadius: 10, border: "none", textAlign: "left", fontSize: 13, fontWeight: 600,
                            background: activeTab === t ? "rgba(124,58,237,0.1)" : "transparent",
                            color: activeTab === t ? C.purpleLight : C.muted, cursor: "pointer", textTransform: "capitalize"
                        }}>{t}</button>
                    ))}
                </div>
                <div style={{ flex: 1, padding: 32, display: "flex", flexDirection: "column" }}>
                    <div style={{ flex: 1 }}>
                        <h3 style={{ margin: "0 0 20px" }}>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</h3>
                        {activeTab === "profile" && (
                            <div className="fade-in">
                                <div style={{ marginBottom: 16 }}><label style={S.label}>Name</label><input value={user.name} disabled style={{ ...S.input, opacity: 0.5 }} /></div>
                                <div><label style={S.label}>Email</label><input value={user.email} disabled style={{ ...S.input, opacity: 0.5 }} /></div>
                            </div>
                        )}
                        {activeTab === "work" && <div className="fade-in" style={{ color: C.muted, fontSize: 14 }}>Manage your engineer expertise, domains, and workload.</div>}
                        {activeTab === "security" && <div className="fade-in" style={{ color: C.muted, fontSize: 14 }}>Security, password, and access management.</div>}
                    </div>
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                        <button onClick={onClose} style={S.btnSm}>Close</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ─── User Dropdown ────────────────────────────────────────────────────────── */
function UserDropdown({ user, logout, onSettings, onClose }) {
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) onClose();
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [onClose]);

    return (
        <div ref={dropdownRef} className="fade-in" style={{
            position: "absolute", top: 54, right: 0, width: 240, background: "rgba(10,10,30,0.98)", backdropFilter: "blur(20px)",
            border: `1px solid ${C.border}`, borderRadius: 16, boxShadow: "0 20px 50px rgba(0,0,0,0.5)", zIndex: 300, overflow: "hidden",
            animation: "dropIn 0.25s cubic-bezier(0.2, 1, 0.2, 1)"
        }}>
            <div style={{ padding: 16, borderBottom: `1px solid ${C.border}` }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{user.name}</div>
                <div style={{ fontSize: 11, color: C.dimmed }}>ENGINEER</div>
            </div>
            <div style={{ padding: 6 }}>
                <button onClick={() => { onSettings(); onClose(); }} style={{ width: "100%", padding: "10px 12px", background: "transparent", border: "none", color: C.text, textAlign: "left", fontSize: 13, cursor: "pointer", borderRadius: 8 }} className="drop-item">⚙️ Settings</button>
            </div>
            <div style={{ padding: 6, borderTop: `1px solid ${C.border}` }}>
                <button onClick={logout} style={{ width: "100%", padding: "10px 12px", background: "transparent", border: "none", color: C.red, textAlign: "left", fontSize: 13, fontWeight: 700, cursor: "pointer", borderRadius: 8 }} className="drop-item">🚪 Sign Out</button>
            </div>
            <style>{`.drop-item:hover { background: rgba(255,255,255,0.05); }`}</style>
        </div>
    );
}

/* ─── Engineer Login Page ──────────────────────────────────────────────────── */
function LoginPage({ onLogin }) {
    const [mode, setMode] = useState("login");
    const [step, setStep] = useState("form"); // "form", "forgot", "reset"
    const [email, setEmail] = useState("");
    const [pass, setPass] = useState("");
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [resetCode, setResetCode] = useState("");
    const [resetPwd, setResetPwd] = useState("");
    const [resetUserId, setResetUserId] = useState(null);

    const submit = async () => {
        if (!email || !pass) return;
        setLoading(true); setError("");
        try {
            const url = mode === "login" ? `${BACKEND}/auth/login-engineer` : `${BACKEND}/auth/register`;
            const body = mode === "login" ? { email, password: pass } : { email, password: pass, name, role: "engineer" };
            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Failed");
            if (data.user.role !== "engineer") throw new Error("This portal is for engineers only. Admin login is separate.");
            localStorage.setItem("eng_token", data.token);
            localStorage.setItem("eng_user", JSON.stringify(data.user));
            onLogin(data.user, data.token);
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    const handleForgotPassword = async () => {
        setLoading(true); setError("");
        try {
            const res = await fetch(`${BACKEND}/auth/forgot-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Request failed");
            if (data.user_id) setResetUserId(data.user_id);
            setStep("reset");
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    const handleResetPassword = async () => {
        setLoading(true); setError("");
        try {
            const res = await fetch(`${BACKEND}/auth/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ user_id: resetUserId, code: resetCode, new_password: resetPwd })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Reset failed");
            alert("Password reset successful! Please login.");
            setStep("form");
            setMode("login");
            setResetCode("");
            setResetPwd("");
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    if (step === "forgot") {
        return (
            <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#060614,#0f0a2a,#060614)", fontFamily: "Inter,sans-serif", padding: 20 }}>
                <div style={{ width: "100%", maxWidth: 420 }}>
                    <div style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`, borderRadius: 18, padding: "28px 30px", backdropFilter: "blur(16px)", boxShadow: "0 8px 40px rgba(0,0,0,0.4)" }}>
                        <h2 style={{ margin: "0 0 8px", fontSize: "1.6rem", fontWeight: 900, color: C.text, textAlign: "center" }}>Forgot Password</h2>
                        <p style={{ margin: "0 0 24px", fontSize: 13, color: C.muted, textAlign: "center" }}>Enter your engineer email to receive a reset code.</p>
                        <label style={S.label}>Email Address</label>
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="engineer@company.com" style={{ ...S.input, marginBottom: 14 }} />
                        {error && <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 8, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: C.red, fontSize: 13 }}>❌ {error}</div>}
                        <button className="btn-hover" onClick={handleForgotPassword} disabled={loading || !email} style={{ ...S.btn, width: "100%", padding: 14, marginBottom: 16 }}>{loading ? "Sending..." : "Send Reset Code →"}</button>
                        <button onClick={() => setStep("form")} style={{ width: "100%", background: "none", border: "none", color: C.dimmed, fontSize: 13, cursor: "pointer" }}>← Back to login</button>
                    </div>
                </div>
            </div>
        );
    }

    if (step === "reset") {
        return (
            <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#060614,#0f0a2a,#060614)", fontFamily: "Inter,sans-serif", padding: 20 }}>
                <div style={{ width: "100%", maxWidth: 420 }}>
                    <div style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`, borderRadius: 18, padding: "28px 30px", backdropFilter: "blur(16px)", boxShadow: "0 8px 40px rgba(0,0,0,0.4)" }}>
                        <h2 style={{ margin: "0 0 8px", fontSize: "1.6rem", fontWeight: 900, color: C.text, textAlign: "center" }}>Reset Password</h2>
                        <p style={{ margin: "0 0 24px", fontSize: 13, color: C.muted, textAlign: "center" }}>Check your email for the reset code.</p>
                        <label style={S.label}>Reset Code</label>
                        <input value={resetCode} onChange={e => setResetCode(e.target.value)} placeholder="6-digit code" style={{ ...S.input, marginBottom: 14 }} />
                        <label style={S.label}>New Password</label>
                        <input type="password" value={resetPwd} onChange={e => setResetPwd(e.target.value)} placeholder="Min. 6 characters" style={{ ...S.input, marginBottom: 16 }} />
                        {error && <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 8, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: C.red, fontSize: 13 }}>❌ {error}</div>}
                        <button className="btn-hover" onClick={handleResetPassword} disabled={loading || resetCode.length < 6 || resetPwd.length < 6} style={{ ...S.btn, width: "100%", padding: 14, marginBottom: 16 }}>{loading ? "Resetting..." : "Reset Password →"}</button>
                        <button onClick={() => setStep("forgot")} style={{ width: "100%", background: "none", border: "none", color: C.dimmed, fontSize: 13, cursor: "pointer" }}>← Resend code</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
            background: "linear-gradient(135deg,#060614,#0f0a2a,#060614)", fontFamily: "Inter,sans-serif", padding: 20
        }}>
            <div className="full-mobile" style={{ width: "100%", maxWidth: 440 }}>
                <div style={{ textAlign: "center", marginBottom: 40 }}>
                    <div style={{
                        width: 64, height: 64, borderRadius: 20, background: `linear-gradient(135deg,${C.purple},${C.blue})`,
                        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 20px",
                        boxShadow: "0 8px 32px rgba(124,58,237,0.4)", animation: "float 6s ease-in-out infinite"
                    }}>⚙️</div>
                    <h1 style={{
                        margin: 0, fontSize: "2.2rem", fontWeight: 900, color: C.text, letterSpacing: "-0.03em"
                    }}>Engineer Portal</h1>
                    <p style={{ margin: "8px 0 0", fontSize: 15, color: C.muted, fontWeight: 500 }}>Sprint management & AI risk dashboard</p>
                </div>

                <div className="p-sm-mobile" style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, borderRadius: 28, padding: "44px 40px", backdropFilter: "blur(24px)", boxShadow: "0 24px 100px rgba(0,0,0,0.6)" }}>
                    <div style={{ display: "flex", borderRadius: 14, overflow: "hidden", border: `1px solid ${C.border}`, marginBottom: 32, background: "rgba(255,255,255,0.02)", padding: 4 }}>
                        {["login", "register"].map(m => (
                            <button key={m} onClick={() => { setMode(m); setError(""); }} style={{
                                flex: 1, padding: "12px", border: "none", borderRadius: 10,
                                background: mode === m ? `linear-gradient(90deg,${C.purple},${C.blue})` : "transparent",
                                color: mode === m ? "#fff" : C.muted, fontWeight: 700, fontSize: 14, cursor: "pointer", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)"
                            }}>
                                {m === "login" ? "Sign In" : "Join Team"}
                            </button>
                        ))}
                    </div>

                    <div className="fade-in">
                        {mode === "register" && (
                            <>
                                <label style={S.label}>Full Name</label>
                                <input value={name} onChange={e => setName(e.target.value)} placeholder="Engineer name" style={{ ...S.input, padding: "14px 18px", marginBottom: 20 }} />
                            </>
                        )}
                        <label style={S.label}>Engineer Email</label>
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="engineer@company.com" style={{ ...S.input, padding: "14px 18px", marginBottom: 20 }} />
                        <label style={S.label}>Password</label>
                        <input type="password" value={pass} onChange={e => setPass(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} placeholder={mode === "register" ? "Min. 6 characters" : "••••••••"} style={{ ...S.input, padding: "14px 18px", marginBottom: mode === "login" ? 10 : 20 }} />

                        {mode === "login" && (
                            <div style={{ textAlign: "right", marginTop: -12, marginBottom: 24 }}>
                                <span onClick={() => { setStep("forgot"); setError(""); }} style={{ fontSize: 13, color: "#a78bfa", cursor: "pointer", fontWeight: 700 }}>Forgot Password?</span>
                            </div>
                        )}

                        {error && (
                            <div style={{ marginBottom: 24, padding: "14px", borderRadius: 14, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: C.red, fontSize: 13, textAlign: "center", fontWeight: 500 }}>
                                {error}
                            </div>
                        )}

                        <button className="btn-hover" onClick={submit} disabled={loading || !email || !pass} style={{ ...S.btn, width: "100%", padding: 16, fontSize: 16, fontWeight: 800, letterSpacing: "0.02em" }}>
                            {loading ? <><Spinner /> {mode === "login" ? "Authenticating..." : "Joining..."}</> : mode === "login" ? "Sign In →" : "Register →"}
                        </button>

                        {mode === "register" && (
                            <p style={{ margin: "12px 0 0", fontSize: 12, color: C.dimmed, textAlign: "center" }}>
                                Only <strong style={{ color: "#a78bfa" }}>engineer</strong> role accounts can access this portal.
                            </p>
                        )}
                    </div>

                    <div style={{ textAlign: "center", marginTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
                        <p style={{ margin: 0, color: C.dimmed, fontSize: 12 }}>
                            Customer / Client app is at <a href="http://localhost:3000" style={{ color: "#a78bfa" }} target="_blank" rel="noreferrer">localhost:3000</a>
                        </p>
                        <p style={{ margin: 0, color: C.dimmed, fontSize: 12 }}>
                            Staff Central is at <a href="http://localhost:3003" style={{ color: C.green }} target="_blank" rel="noreferrer">localhost:3003</a>
                        </p>
                        <p style={{ margin: 0, color: C.dimmed, fontSize: 12 }}>
                            Admin Portal is at <a href="http://localhost:3002" style={{ color: "#f59e0b" }} target="_blank" rel="noreferrer">localhost:3002</a>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ─── Notification Bell ─────────────────────────────────────────────────────── */
function NotificationBell({ token }) {
    const [data, setData] = useState({ notifications: [], unread_count: 0 });
    const [open, setOpen] = useState(false);
    const authHeader = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

    const load = useCallback(async () => {
        if (!token) return;
        try {
            const res = await fetch(`${BACKEND}/notifications/`, { headers: authHeader });
            const d = await res.json();
            setData(d);
        } catch { }
    }, [token]);

    useEffect(() => {
        load();
        const id = setInterval(load, 30000); // refresh every 30s
        return () => clearInterval(id);
    }, [load]);

    const markRead = async (id) => {
        try {
            await fetch(`${BACKEND}/notifications/${id}/read`, { method: "PUT", headers: authHeader });
            load();
            setOpen(false);
        } catch { }
    };

    const markAllRead = async () => {
        try {
            await fetch(`${BACKEND}/notifications/read-all`, { method: "PUT", headers: authHeader });
            load();
        } catch { }
    };

    return (
        <div style={{ position: "relative" }}>
            <button 
                onClick={() => setOpen(!open)}
                style={{ background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, borderRadius: 10, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative" }}
            >
                <span style={{ fontSize: 18 }}>🔔</span>
                {data.unread_count > 0 && (
                    <span style={{ position: "absolute", top: -4, right: -4, background: C.red, color: "#fff", fontSize: 9, fontWeight: 900, padding: "2px 5px", borderRadius: 10, boxShadow: "0 2px 8px rgba(239,68,68,0.4)" }}>
                        {data.unread_count}
                    </span>
                )}
            </button>

            {open && (
                <div className="fade-in" style={{ position: "absolute", top: 48, right: 0, width: 320, background: "#1e293b", border: `1px solid ${C.border}`, borderRadius: 16, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", zIndex: 1000, overflow: "hidden" }}>
                    <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.02)" }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: C.text }}>Notifications</span>
                        {data.unread_count > 0 && (
                            <button onClick={markAllRead} style={{ background: "none", border: "none", color: "#a78bfa", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Mark all as read</button>
                        )}
                    </div>
                    <div style={{ maxHeight: 360, overflowY: "auto" }}>
                        {data.notifications.length === 0 ? (
                            <div style={{ padding: 40, textAlign: "center", color: C.dimmed, fontSize: 13 }}>No notifications yet.</div>
                        ) : (
                            data.notifications.map(n => (
                                <div 
                                    key={n.id} 
                                    onClick={() => markRead(n.id)}
                                    style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, background: n.read ? "transparent" : "rgba(124,58,237,0.05)", cursor: "pointer", transition: "all 0.2s" }}
                                    className="card-hover"
                                >
                                    <div style={{ fontSize: 12, fontWeight: 800, color: n.read ? C.muted : C.text, marginBottom: 4 }}>{n.title}</div>
                                    <div style={{ fontSize: 11, color: C.dimmed, lineHeight: 1.4 }}>{n.message}</div>
                                    <div style={{ fontSize: 9, color: C.dimmed, marginTop: 8, textAlign: "right" }}>{new Date(n.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/* ─── Main Engineer App ─────────────────────────────────────────────────────── */
export default function App() {
    const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("eng_user")); } catch { return null; } });
    const [token, setToken] = useState(() => localStorage.getItem("eng_token") || "");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [projectId, setProjectId] = useState("");
    const [projectIdInput, setProjectIdInput] = useState("");
    const [sprints, setSprints] = useState([]);
    const [summary, setSummary] = useState(null);
    const [projectStatus, setProjectStatus] = useState("");
    const [finalizing, setFinalizing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [domain, setDomain] = useState("SaaS");
    const [timelineRem, setTimelineRem] = useState(10);
    const [budgetRem, setBudgetRem] = useState(5);
    const [lastRefresh, setLastRefresh] = useState(null);
    const [domainOptions, setDomainOptions] = useState(["SaaS"]);
    const [pkgRoadmaps, setPkgRoadmaps] = useState(null);
    const [pendingProjects, setPendingProjects] = useState([]);

    const authHeader = token ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } : {};

    const onLogin = (u, t) => { setUser(u); setToken(t); };
    const logout = () => {
        localStorage.removeItem("eng_token");
        localStorage.removeItem("eng_user");
        setUser(null); setToken(""); setSprints([]); setSummary(null);
    };

    /* ── Load Sprints ──────────────────────────────────────────────────────── */
    const loadSprints = useCallback(async (pid) => {
        const id = pid || projectId;
        if (!id || isNaN(Number(id))) return;
        setLoading(true); setError("");
        try {
            const [sRes, sumRes, pRes] = await Promise.all([
                fetch(`${BACKEND}/sprints/${id}`, { headers: authHeader }),
                fetch(`${BACKEND}/sprints/${id}/summary`, { headers: authHeader }),
                fetch(`${BACKEND}/projects/${id}`, { headers: authHeader })
            ]);

            if (sRes.status === 401 || sumRes.status === 401 || pRes.status === 401) {
                localStorage.removeItem("eng_token");
                localStorage.removeItem("eng_user");
                window.location.reload();
                return;
            }

            const sData = await sRes.json();
            const sumData = await sumRes.json();
            const pData = await pRes.json();

            if (!sRes.ok || !sumRes.ok || !pRes.ok) {
                throw new Error(sData?.detail || pData?.detail || "Failed to load project data");
            }

            setSprints(sData.sprints || []);
            setSummary(sumData);
            
            // Auto-detect domain, budget, and weeks remaining
            if (pData.domain) setDomain(pData.domain);
            if (pData.status) setProjectStatus(pData.status);
            if (typeof pData.estimated_budget === "number") setBudgetRem(Number(pData.estimated_budget.toFixed(2)));
            
            // Compute remaining weeks from sprints not completed
            const remainingWeeks = (sData.sprints || []).reduce((acc, s) => {
                if (s.status !== "completed") {
                    const w = (s.end_week || 0) - (s.start_week || 0) + 1;
                    return acc + (w > 0 ? w : 0);
                }
                return acc;
            }, 0);
            if (remainingWeeks > 0) setTimelineRem(remainingWeeks);
            setLastRefresh(new Date());
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    }, [projectId, token, authHeader]);

    const loadProject = (idOverride) => {
        const inputId = idOverride && typeof idOverride !== 'object' ? idOverride : projectIdInput;
        if (!String(inputId).trim()) return;
        const pid = Number(String(inputId).trim());
        if (isNaN(pid)) {
            setError("Invalid Project ID. Please enter a number.");
            return;
        }
        setError(""); // Clear error on success
        setProjectId(pid);
        // Fetch project details to auto-fill domain/budget/weeks
        (async () => {
            try {
                const res = await fetch(`${BACKEND}/projects/${pid}`, { headers: authHeader });
                const d = await res.json();
                if (res.ok) {
                    if (d.domain) setDomain(d.domain);
                    if (typeof d.estimated_duration_weeks === "number") setTimelineRem(d.estimated_duration_weeks);
                    if (typeof d.estimated_budget === "number") setBudgetRem(d.estimated_budget);
                }
            } catch { }
            finally { loadSprints(pid); }
        })();
    };

    /* ── Auto-refresh every 20 seconds ────────────────────────────────────── */
    useEffect(() => {
        if (!projectId || !token) return;
        const id = setInterval(() => loadSprints(), 20000);
        return () => clearInterval(id);
    }, [projectId, token, loadSprints]);

    /* ── Load Pending Projects ─────────────────────────────────────────────── */
    useEffect(() => {
        const loadPending = async () => {
            try {
                const res = await fetch(`${BACKEND}/projects/pending`, { headers: authHeader });
                const data = await res.json();
                setPendingProjects(data.projects || []);
            } catch { }
        };
        if (token) loadPending();
    }, [token]);
    const finalizeProject = async () => {
        if (!projectId || finalizing) return;
        setFinalizing(true);
        try {
            const res = await fetch(`${BACKEND}/projects/${projectId}/finalize`, {
                method: "POST",
                headers: authHeader
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Finalization failed");
            setProjectStatus("COMPLETED");
            loadSprints(); // refresh all data
        } catch (e) {
            setError(e.message);
        } finally {
            setFinalizing(false);
        }
    };

    useEffect(() => {
        const loadDomains = async () => {
            try {
                const r = await fetch(`${BACKEND}/projects/domains`);
                const d = await r.json();
                if (r.ok && Array.isArray(d.domains)) setDomainOptions(d.domains);
            } catch { }
        };
        loadDomains();
    }, []);

    /* ── Guard ─────────────────────────────────────────────────────────────── */
    if (!user) return <LoginPage onLogin={onLogin} />;


    const pct = summary?.percent || 0;
    const highestRisk = summary?.highest_risk;

    const completedSprints = sprints.filter(s => s.status === "completed");
    const avgCompletion = completedSprints.length > 0
        ? Math.round(completedSprints.reduce((acc, s) => acc + (s.completion_rate || 100), 0) / completedSprints.length)
        : 0;

    return (
        <div style={{ minHeight: "100vh", background: `linear-gradient(135deg,${C.bg},#0f0a2a,${C.bg})`, fontFamily: "Inter,sans-serif", color: C.text }}>
            <style>{GLOBAL_CSS}</style>

            {/* ── HEADER ────────────────────────────────────────────────────────── */}
            <header style={{
                height: 64, padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between",
                background: "rgba(255,255,255,0.03)", borderBottom: `1px solid ${C.border}`, backdropFilter: "blur(12px)",
                position: "sticky", top: 0, zIndex: 100
            }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <button 
                        className="hide-desktop"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        style={{ background: "none", border: "none", color: C.text, fontSize: 24, cursor: "pointer", display: "none" }}
                    >
                        {isMenuOpen ? "✕" : "☰"}
                    </button>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{
                            width: 36, height: 36, borderRadius: 10, background: `linear-gradient(135deg,${C.purple},${C.blue})`,
                            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18
                        }}>⚙️</div>
                        <div className="hide-mobile">
                            <div style={{
                                fontWeight: 900, fontSize: "1.05rem", background: `linear-gradient(90deg,#a78bfa,#60a5fa)`,
                                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
                            }}>Engineer Portal</div>
                            <div style={{ fontSize: 11, color: C.dimmed, fontWeight: 600 }}>Project Management</div>
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <NotificationBell token={token} />
                    <div style={{ position: "relative" }}>
                        <div 
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", padding: "4px 8px", borderRadius: 12 }}
                            className="drop-item"
                        >
                            <div style={{ textAlign: "right", marginRight: 8 }} className="hide-mobile">
                                <div style={{ fontSize: 13, fontWeight: 800, color: C.text }}>{user.name}</div>
                                <div style={{ fontSize: 10, color: C.dimmed }}>Project Engineer</div>
                            </div>
                            <div style={{
                                width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg,${C.purple},${C.blue})`,
                                display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13, boxShadow: "0 4px 12px rgba(124,58,237,0.3)",
                                border: `2px solid ${isDropdownOpen ? C.purpleLight : "transparent"}`, transition: "0.2s"
                            }}>
                                {user.name?.[0]?.toUpperCase()}
                            </div>
                        </div>
                        {isDropdownOpen && <UserDropdown user={user} logout={logout} onSettings={() => setIsSettingsOpen(true)} onClose={() => setIsDropdownOpen(false)} />}
                    </div>
                </div>
            </header>

            {/* Mobile Menu Overlay */}
            {isMenuOpen && (
                <div className="fade-in hide-desktop" style={{
                    position: "fixed", top: 64, left: 0, right: 0, bottom: 0,
                    background: "rgba(6,6,20,0.98)", backdropFilter: "blur(20px)",
                    zIndex: 190, padding: "24px", display: "flex", flexDirection: "column"
                }}>
                    <div style={{ padding: "20px 0", borderBottom: `1px solid ${C.border}` }}>
                        <div style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 4 }}>{user.name}</div>
                        <div style={{ fontSize: 13, color: C.dimmed }}>Project Engineer</div>
                    </div>
                    {lastRefresh && <div style={{ fontSize: 11, color: C.dimmed, marginTop: 12 }}>Last refresh: {lastRefresh.toLocaleTimeString()}</div>}
                    <button onClick={() => { setIsSettingsOpen(true); setIsMenuOpen(false); }} style={{ ...S.btnSm, marginTop: 24, padding: 14 }}>⚙️ Settings</button>
                    <button onClick={logout} style={{ ...S.btn, marginTop: 12, background: "rgba(239,68,68,0.1)", border: `1px solid ${C.red}44`, color: C.red }}>Sign Out</button>
                </div>
            )}

            <main style={{ width: "100%", padding: "24px 24px 60px" }} className="p-sm-mobile">

                {/* Pending Projects */}
                {pendingProjects.length > 0 && (
                    <Card title="Pending Projects" icon="📝">
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                            {pendingProjects.map(p => (
                                <div key={p.project_id} style={{ ...S.card, flex: "1 1 260px", marginBottom: 0, border: p.is_assigned ? `1px solid ${C.purple}` : `1px solid ${C.border}`, background: p.is_assigned ? "rgba(124,58,237,0.05)" : "transparent" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                            <strong style={{ color: "#a78bfa" }}>#{p.project_id}</strong>
                                            {p.is_assigned && <span style={{ fontSize: 9, padding: "2px 6px", borderRadius: 4, background: GRAD.primary, color: "#fff", fontWeight: 800 }}>ASSIGNED TO YOU</span>}
                                        </div>
                                        <span style={{ fontSize: 11, color: C.dimmed }}>{p.status}</span>
                                    </div>
                                    <div style={{ fontSize: 13, color: C.text, marginTop: 6 }}>{p.title || p.domain}</div>
                                    <div style={{ display: "flex", gap: 10, marginTop: 8, fontSize: 12, color: C.muted }}>
                                        <span>⏱ {p.duration_weeks}w</span>
                                        <span>💰 ₹{Number(p.budget ?? 0).toFixed(2)}L</span>
                                        <span>🎯 {p.domain}</span>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
                                        <button className="btn-hover" onClick={() => { setProjectIdInput(String(p.project_id)); loadProject(p.project_id); }} style={{ ...S.btnSm, background: `linear-gradient(90deg,${C.purple},${C.blue})`, border: "none", color: "#fff" }}>Open</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}

                {/* Project Selector */}
                <Card title="Project" icon="📁">
                    <p style={{ margin: "0 0 14px", fontSize: 13, color: C.muted }}>
                        Enter the Project ID from the customer's AI analysis to view and update sprints.
                        The Project ID is shown after running analysis at <a href="http://localhost:3000" style={{ color: "#a78bfa" }}>localhost:3000</a>.
                    </p>
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                        <input
                            value={projectIdInput}
                            onChange={e => setProjectIdInput(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && loadProject()}
                            placeholder="e.g. 4231"
                            style={{ ...S.input, maxWidth: 200 }}
                        />
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <label style={{ ...S.label, marginBottom: 0 }}>Domain</label>
                            <select value={domain} onChange={e => setDomain(e.target.value)}
                                style={{ ...S.input, maxWidth: 180, cursor: "pointer" }}>
                                {domainOptions.map(d => (<option key={d} value={d}>{d}</option>))}
                            </select>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <label style={{ ...S.label, marginBottom: 0 }}>Weeks Remaining</label>
                            <input type="number" min={1} max={52} value={timelineRem}
                                onChange={e => setTimelineRem(Number(e.target.value))}
                                style={{ ...S.input, maxWidth: 130 }} />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <label style={{ ...S.label, marginBottom: 0 }}>Budget Remaining (₹L)</label>
                            <input type="number" min={0} step={0.5} value={budgetRem}
                                onChange={e => setBudgetRem(Number(e.target.value))}
                                style={{ ...S.input, maxWidth: 150 }} />
                        </div>
                        <div style={{ display: "flex", alignItems: "flex-end" }}>
                            <button className="btn-hover" onClick={loadProject} disabled={!projectIdInput.trim() || loading}
                                style={{ ...S.btn, opacity: !projectIdInput.trim() || loading ? 0.5 : 1 }}>
                                {loading ? <><Spinner />Loading...</> : "Load Sprints"}
                            </button>
                        </div>
                    </div>
                    {error && <div style={{ marginTop: 12, color: C.red, fontSize: 13 }}>❌ {error}</div>}
                </Card>

                {/* ── Stats Dashboard ────────────────────────────────────────────── */}
                {summary && (
                    <div className="fade-in" style={{ display: "flex", gap: 14, marginBottom: 18, flexWrap: "wrap" }}>
                        {/* Progress Ring */}
                        <div style={{
                            ...S.card, minWidth: 160, textAlign: "center", display: "flex", flexDirection: "column",
                            alignItems: "center", justifyContent: "center", padding: "20px 18px", marginBottom: 0, flex: "0 0 auto"
                        }}>
                            <div style={{ position: "relative", display: "inline-block" }}>
                                <ProgressRing pct={pct} size={96} stroke={10} />
                                <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center" }}>
                                    <div style={{ fontSize: "1.3rem", fontWeight: 800 }}>{pct}%</div>
                                </div>
                            </div>
                            <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>Overall Progress</div>
                        </div>

                        {/* Stats */}
                        {[
                            { label: "Total", val: summary.total, color: C.muted, icon: "📋" },
                            { label: "Completed", val: summary.completed, color: C.green, icon: "✅" },
                            { label: "In Progress", val: summary.in_progress, color: C.blue, icon: "🔄" },
                            { label: "Pending", val: summary.pending, color: C.dimmed, icon: "⏸️" },
                        ].map(s => (
                            <div key={s.label} style={{
                                ...S.card, flex: 1, minWidth: 120, textAlign: "center",
                                padding: "20px 16px", marginBottom: 0, display: "flex", flexDirection: "column",
                                alignItems: "center", justifyContent: "center"
                            }}>
                                <div style={{ fontSize: "1.1rem", marginBottom: 6 }}>{s.icon}</div>
                                <div style={{ fontSize: "1.8rem", fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.val}</div>
                                <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>{s.label}</div>
                            </div>
                        ))}

                        {/* Risk Summary */}
                        {highestRisk && (
                            <div style={{
                                ...S.card, flex: 1, minWidth: 160, marginBottom: 0, display: "flex",
                                flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "20px 16px"
                            }}>
                                <div style={{ fontSize: "1.6rem", marginBottom: 8 }}>{highestRisk === "HIGH" ? "🚨" : highestRisk === "MEDIUM" ? "⚠️" : "✅"}</div>
                                <span style={S.badge(highestRisk)}>{highestRisk} RISK</span>
                                <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>Highest Risk</div>
                            </div>
                        )}

                        {/* Avg module completion */}
                        {completedSprints.length > 0 && (
                            <div style={{
                                ...S.card, flex: 1, minWidth: 160, marginBottom: 0, textAlign: "center",
                                padding: "20px 16px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"
                            }}>
                                <div style={{ fontSize: "1.8rem", fontWeight: 800, color: C.purple, lineHeight: 1 }}>{avgCompletion}%</div>
                                <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>Avg Module Completion</div>
                            </div>
                        )}
                    </div>
                )}

                {/* ── Project Completion ────────────────────────────────────────── */}
                {projectId && pct === 100 && projectStatus !== "COMPLETED" && (
                    <div className="fade-in" style={{
                        ...S.card, background: "rgba(16,185,129,0.05)", border: `1px solid ${C.green}44`,
                        display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap", padding: "24px 30px"
                    }}>
                        <div>
                            <h3 style={{ margin: "0 0 6px", fontSize: "1.2rem", color: C.green, fontWeight: 800 }}>🏆 All Sprints Completed!</h3>
                            <p style={{ margin: 0, fontSize: 13, color: C.muted }}>Ready to finalize the project and notify the customer?</p>
                        </div>
                        <button className="btn-hover" onClick={finalizeProject} disabled={finalizing} style={{
                            ...S.btn, background: `linear-gradient(90deg,${C.green},#059669)`, padding: "12px 30px", fontSize: 15,
                            boxShadow: `0 4px 20px rgba(16,185,129,0.3)`
                        }}>
                            {finalizing ? <><Spinner />Finalizing...</> : "🎉 Finalize & Notify Customer"}
                        </button>
                    </div>
                )}

                {projectStatus === "COMPLETED" && (
                    <div className="fade-in" style={{
                        ...S.card, background: "rgba(16,185,129,0.1)", border: `1px solid ${C.green}66`,
                        textAlign: "center", padding: "30px 40px"
                    }}>
                        <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>✨</div>
                        <h3 style={{ margin: "0 0 8px", fontSize: "1.4rem", color: C.green, fontWeight: 900 }}>PROJECT FINISHED</h3>
                        <p style={{ margin: 0, fontSize: 14, color: C.muted }}>The project has been officially completed and is now available in the Admin Analytics.</p>
                    </div>
                )}

                {/* ── Sprint Cards ───────────────────────────────────────────────── */}
                {sprints.length > 0 && (
                    <Card title="Sprint Management" icon="🗂️">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
                            <p style={{ margin: 0, fontSize: 13, color: C.muted }}>
                                Update sprint status below. Marking a sprint <strong style={{ color: C.green }}>Complete</strong> automatically triggers Gemini AI risk reassessment.
                            </p>
                            <button className="btn-hover" onClick={() => loadSprints()} style={{ ...S.btnSm, display: "flex", alignItems: "center", gap: 6 }}>
                                {loading ? <Spinner /> : "↻"} Refresh
                            </button>
                        </div>

                        {sprints.map(sprint => (
                            <SprintCard
                                key={sprint.id}
                                sprint={sprint}
                                projectId={projectId}
                                domain={domain}
                                timelineRemaining={timelineRem}
                                budgetRemaining={budgetRem}
                                token={token}
                                user={user}
                                onUpdate={() => loadSprints()}
                            />
                        ))}
                    </Card>
                )}
                {/* Package Roadmaps */}
                <Card title="Package Roadmaps" icon="🗺️">
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <button className="btn-hover" onClick={async () => {
                            if (!projectId) return;
                            try {
                                const p = await fetch(`${BACKEND}/projects/${projectId}`, { headers: authHeader });
                                const pd = await p.json();
                                const req = {
                                    description: "Package comparison",
                                    domain: pd.domain || domain,
                                    features: [],
                                    timeline: pd.estimated_duration_weeks || timelineRem,
                                    budget: pd.estimated_budget || budgetRem,
                                };
                                const res = await fetch(`${BACKEND}/projects/roadmaps/all`, {
                                    method: "POST", headers: authHeader, body: JSON.stringify(req)
                                });
                                const d = await res.json();
                                setPkgRoadmaps(d.roadmaps || null);
                            } catch {}
                        }} disabled={!projectId} style={{ ...S.btnSm, opacity: !projectId ? 0.4 : 1, cursor: !projectId ? "not-allowed" : "pointer" }}>View All Package Roadmaps</button>
                        {!projectId && <span style={{ fontSize: 12, color: C.dimmed }}>Load a project first to view roadmaps.</span>}
                    </div>
                    {pkgRoadmaps && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12, marginTop: 12 }}>
                            {["Budget", "Balanced", "Premium", "Custom"].map(k => {
                                const rm = pkgRoadmaps[k];
                                const img = rm?.roadmap_image;
                                const total = rm?.roadmap?.total_weeks;
                                return (
                                    <div key={k} style={{ ...S.card, marginBottom: 0 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <strong style={{ color: "#a78bfa" }}>{k}</strong>
                                            {total && <span style={{ fontSize: 11, color: C.dimmed }}>{total}w</span>}
                                        </div>
                                        {img ? <img src={`http://localhost:9000${img}`} alt={`${k} roadmap`} loading="lazy" style={{ width: "100%", height: "auto", borderRadius: 10, marginTop: 8 }} /> : <div style={{ height: 120, background: "rgba(255,255,255,0.06)", borderRadius: 10, marginTop: 8 }} />}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </Card>

                {/* Empty state */}
                {projectId && sprints.length === 0 && !loading && !error && (
                    <Card>
                        <div style={{ textAlign: "center", padding: "40px 20px" }}>
                            <div style={{ fontSize: "3.5rem", marginBottom: 16 }}>📋</div>
                            <p style={{ color: C.muted, fontSize: 14 }}>
                                No sprints found for project <strong style={{ color: "#a78bfa" }}>#{projectId}</strong>.<br />
                                Make sure the customer has run an analysis and the roadmap has been generated at{" "}
                                <a href="http://localhost:3000" style={{ color: "#a78bfa" }}>localhost:3000</a>.
                            </p>
                        </div>
                    </Card>
                )}

                {/* Getting Started */}
                {!projectId && (
                    <Card title="Getting Started" icon="🚀">
                        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                            {[
                                { step: "1", icon: "🔬", title: "Customer Analyzes", desc: "Customer visits localhost:3000, fills out project details, and clicks Analyze. The system generates sprints and returns a Project ID." },
                                { step: "2", icon: "⚙️", title: "Engineer Logs In", desc: "Engineer registers or logs in here at localhost:3001 with the 'engineer' role." },
                                { step: "3", icon: "📋", title: "Load Project", desc: "Enter the Project ID. Domain, weeks remaining, and budget can be adjusted as the project evolves." },
                                { step: "4", icon: "🤖", title: "Update & Assess", desc: "Mark sprints as In Progress or Complete. Completing a sprint auto-triggers Gemini AI risk analysis." },
                            ].map(s => (
                                <div key={s.step} style={{ flex: 1, minWidth: 200, padding: "16px", background: "rgba(255,255,255,0.03)", borderRadius: 12, border: `1px solid ${C.border}` }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                                        <div style={{ width: 26, height: 26, borderRadius: "50%", background: `linear-gradient(135deg,${C.purple},${C.blue})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800 }}>{s.step}</div>
                                        <span style={{ fontSize: "1.1rem" }}>{s.icon}</span>
                                        <strong style={{ fontSize: 13, color: C.text }}>{s.title}</strong>
                                    </div>
                                    <p style={{ margin: 0, fontSize: 12, color: C.muted, lineHeight: 1.6 }}>{s.desc}</p>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}
            </main>

            {isSettingsOpen && <SettingsModal user={user} onClose={() => setIsSettingsOpen(false)} />}
        </div>
    );
}
