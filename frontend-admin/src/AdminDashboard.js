import { useEffect, useState, useCallback } from "react";

const BACKEND = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";

/* ─── Design Tokens (matches App.js) ────────────────────────────────────── */
const C = {
  bg: "#060614",
  surface: "rgba(255,255,255,0.04)",
  border: "rgba(255,255,255,0.08)",
  purple: "#7c3aed",
  blue: "#2563eb",
  green: "#10b981",
  yellow: "#f59e0b",
  red: "#ef4444",
  orange: "#f97316",
  cyan: "#06b6d4",
  text: "#e8e8f0",
  muted: "#94a3b8",
  dimmed: "#64748b",
};

const DOMAIN_COLORS = [
  "#7c3aed", "#2563eb", "#10b981", "#f59e0b", "#ef4444",
  "#f97316", "#06b6d4", "#ec4899", "#8b5cf6", "#14b8a6",
  "#a855f7", "#3b82f6", "#22c55e", "#eab308",
];

const GRAD = {
  primary: `linear-gradient(135deg, ${"#7c3aed"}, ${"#2563eb"})`,
  accent:  `linear-gradient(135deg, #a78bfa, #60a5fa)`,
  success: `linear-gradient(135deg, #10b981, #34d399)`,
  warm:    `linear-gradient(135deg, #f59e0b, #ef4444)`,
  hero:    `linear-gradient(160deg, #07071a 0%, #0f0f2e 50%, #07071a 100%)`,
};

const DOMAIN_ICONS = {
  "E-commerce": "🛍️", "Food Platform": "🍔", "FinTech": "💳", "Healthcare": "🏥",
  "Education": "📚", "SaaS": "☁️", "Logistics": "🚚", "Real Estate": "🏠",
  "Social Media": "📱", "Gaming": "🎮", "Cybersecurity": "🛡️", "Travel & Hospitality": "✈️",
  "IoT & Smart Systems": "⚡", "HR & Workforce": "👥", "AI & Machine Learning": "🤖",
  "CRM & Sales": "📊", "Media & OTT": "🎬", "LegalTech": "⚖️", "AgriTech": "🌾",
  "Manufacturing & ERP": "🏭", "Blockchain & Web3": "🔗", "Supply Chain": "📦",
};

/* ─── Shared Styles ─────────────────────────────────────────────────────── */
const card = {
  background: C.surface,
  border: `1px solid ${C.border}`,
  borderRadius: 16,
  padding: "22px 26px",
  backdropFilter: "blur(16px)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.3)",
};

const btnSm = {
  padding: "7px 16px",
  background: "rgba(255,255,255,0.07)",
  border: `1px solid ${C.border}`,
  borderRadius: 8,
  color: C.muted,
  fontWeight: 600,
  fontSize: 12,
  cursor: "pointer",
  fontFamily: "Inter,sans-serif",
};

/* ─── KPI Card ──────────────────────────────────────────────────────────── */
function KPICard({ icon, label, value, sub, color, trend }) {
  return (
    <div style={{
      ...card, flex: "1 1 180px", textAlign: "center", padding: "20px 16px",
      background: `linear-gradient(135deg, ${C.surface}, rgba(${color === C.green ? "16,185,129" : color === C.purple ? "124,58,237" : color === C.blue ? "37,99,235" : color === C.yellow ? "245,158,11" : "255,255,255"},0.06))`,
    }}>
      <div style={{ fontSize: "1.5rem", marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: "1.6rem", fontWeight: 800, color: color || C.text, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 12, color: C.muted, marginTop: 6, fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: C.dimmed, marginTop: 4 }}>{sub}</div>}
      {trend && <div style={{ fontSize: 11, color: trend > 0 ? C.green : trend < 0 ? C.red : C.muted, marginTop: 4, fontWeight: 600 }}>{trend > 0 ? "↑" : trend < 0 ? "↓" : "→"} {Math.abs(trend)}%</div>}
    </div>
  );
}

/* ─── Bar Chart (CSS-based) ─────────────────────────────────────────────── */
function BarChart({ data, valueKey, labelKey, title, colorArr }) {
  if (!data || data.length === 0) return null;
  const maxVal = Math.max(...data.map(d => d[valueKey]), 1);

  return (
    <div style={{ ...card, marginBottom: 18 }}>
      <p style={{ margin: "0 0 16px", fontSize: "0.75rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>{title}</p>
      {data.map((d, i) => (
        <div key={i} style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13 }}>
            <span style={{ color: C.text, fontWeight: 500 }}>{d[labelKey]}</span>
            <span style={{ color: C.muted, fontWeight: 600 }}>₹{Number(d[valueKey] || 0).toFixed(2)}L</span>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
            <div style={{
              height: "100%",
              width: `${(d[valueKey] / maxVal) * 100}%`,
              background: `linear-gradient(90deg, ${colorArr[i % colorArr.length]}, ${colorArr[(i + 1) % colorArr.length]})`,
              borderRadius: 999,
              transition: "width 0.8s ease",
            }} />
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 4, fontSize: 11, color: C.dimmed }}>
            <span>{d.projects || 0} projects</span>
            <span>Margin: {d.margin_pct || 25}%</span>
            <span>Profit: ₹{d.profit || 0}L</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── SVG Line Chart ────────────────────────────────────────────────────── */
function LineChart({ data, title, predictions }) {
  if (!data || data.length === 0) return null;

  const allValues = [...data.map(d => d.revenue), ...(predictions || [])];
  const maxVal = Math.max(...allValues, 1) * 1.1;
  const W = 600, H = 200, PAD = 40;
  const totalPts = data.length + (predictions?.length || 0);
  const dx = (W - PAD * 2) / Math.max(totalPts - 1, 1);

  const toY = v => PAD + (H - PAD * 2) * (1 - v / maxVal);
  const toX = i => PAD + i * dx;

  const actualPoints = data.map((d, i) => `${toX(i)},${toY(d.revenue)}`).join(" ");

  let predPoints = "";
  if (predictions?.length > 0) {
    const startIdx = data.length - 1;
    const startPt = `${toX(startIdx)},${toY(data[data.length - 1].revenue)}`;
    predPoints = startPt + " " + predictions.map((v, i) => `${toX(data.length + i)},${toY(v)}`).join(" ");
  }

  // Grid lines
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(pct => {
    const y = PAD + (H - PAD * 2) * (1 - pct);
    const val = (maxVal * pct).toFixed(1);
    return { y, val };
  });

  return (
    <div style={{ ...card, marginBottom: 18 }}>
      <p style={{ margin: "0 0 16px", fontSize: "0.75rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>{title}</p>
      <div style={{ overflowX: "auto" }}>
        <svg viewBox={`0 0 ${W} ${H + 30}`} style={{ width: "100%", maxHeight: 280, fontFamily: "Inter,sans-serif" }}>
          {/* Grid */}
          {gridLines.map((g, i) => (
            <g key={i}>
              <line x1={PAD} y1={g.y} x2={W - PAD} y2={g.y} stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
              <text x={PAD - 5} y={g.y + 4} fontSize={9} fill={C.dimmed} textAnchor="end">₹{g.val}L</text>
            </g>
          ))}

          {/* Actual data area */}
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.purple} stopOpacity="0.3" />
              <stop offset="100%" stopColor={C.purple} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.green} stopOpacity="0.2" />
              <stop offset="100%" stopColor={C.green} stopOpacity="0" />
            </linearGradient>
          </defs>

          {data.length > 1 && (
            <polygon
              points={`${toX(0)},${H - PAD} ${actualPoints} ${toX(data.length - 1)},${H - PAD}`}
              fill="url(#areaGrad)"
            />
          )}

          {/* Actual line */}
          <polyline points={actualPoints} fill="none" stroke={C.purple} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

          {/* Prediction line */}
          {predPoints && (
            <polyline points={predPoints} fill="none" stroke={C.green} strokeWidth={2} strokeDasharray="6,4" strokeLinecap="round" strokeLinejoin="round" />
          )}

          {/* Data dots */}
          {data.map((d, i) => (
            <g key={i}>
              <circle cx={toX(i)} cy={toY(d.revenue)} r={4} fill={C.purple} stroke="#1a1a2e" strokeWidth={2} />
              <text x={toX(i)} y={H + 12} fontSize={8} fill={C.dimmed} textAnchor="middle">
                {d.month.slice(5)}
              </text>
            </g>
          ))}

          {/* Prediction dots */}
          {predictions?.map((v, i) => (
            <g key={`p${i}`}>
              <circle cx={toX(data.length + i)} cy={toY(v)} r={3.5} fill={C.green} stroke="#1a1a2e" strokeWidth={2} />
              <text x={toX(data.length + i)} y={H + 12} fontSize={8} fill={C.green} textAnchor="middle">P{i + 1}</text>
            </g>
          ))}
        </svg>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", gap: 20, marginTop: 8, fontSize: 11 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 16, height: 3, background: C.purple, borderRadius: 2, display: "inline-block" }} /> Actual Revenue
        </span>
        {predictions?.length > 0 && (
          <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.green }}>
            <span style={{ width: 16, height: 3, background: C.green, borderRadius: 2, display: "inline-block", borderTop: "1px dashed " + C.green }} /> AI Prediction
          </span>
        )}
      </div>
    </div>
  );
}

/* ─── Donut Chart ───────────────────────────────────────────────────────── */
function DonutChart({ data, title }) {
  if (!data || data.length === 0) return null;

  const total = data.reduce((s, d) => s + d.revenue, 0) || 1;
  const size = 160;
  const cx = size / 2, cy = size / 2, r = 58, strokeW = 18;

  let cumAngle = -90;
  const circ = 2 * Math.PI * r;

  const segments = data.map((d, i) => {
    const pct = d.revenue / total;
    const dashLen = circ * pct;
    const dashOff = circ * (1 - pct);
    const rotation = cumAngle;
    cumAngle += pct * 360;
    return { ...d, pct, dashLen, dashOff, rotation, color: DOMAIN_COLORS[i % DOMAIN_COLORS.length] };
  });

  return (
    <div style={{ ...card, marginBottom: 18 }}>
      <p style={{ margin: "0 0 16px", fontSize: "0.75rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>{title}</p>
      <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
        <svg width={size} height={size}>
          {segments.map((seg, i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none"
              stroke={seg.color} strokeWidth={strokeW}
              strokeDasharray={`${seg.dashLen} ${seg.dashOff}`}
              transform={`rotate(${seg.rotation} ${cx} ${cy})`}
              style={{ transition: "stroke-dasharray 0.6s ease" }}
            />
          ))}
          <text x={cx} y={cy - 6} textAnchor="middle" fontSize={18} fontWeight={800} fill={C.text}>₹{total.toFixed(1)}L</text>
          <text x={cx} y={cy + 12} textAnchor="middle" fontSize={10} fill={C.muted}>Total Revenue</text>
        </svg>
        <div style={{ flex: 1, minWidth: 160 }}>
          {segments.map((seg, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: seg.color, flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: C.text, flex: 1 }}>{seg.domain}</span>
              <span style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>₹{Number(seg.revenue || 0).toFixed(2)}L</span>
              <span style={{ fontSize: 11, color: C.dimmed }}>({(seg.pct * 100).toFixed(0)}%)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Growth Prediction Card ────────────────────────────────────────────── */
function GrowthCard({ prediction }) {
  if (!prediction || prediction.trend === "insufficient_data") {
    return (
      <div style={{ ...card, marginBottom: 18, textAlign: "center", padding: "28px 20px" }}>
        <div style={{ fontSize: "2rem", marginBottom: 8 }}>📊</div>
        <p style={{ color: C.muted, fontSize: 13, margin: 0 }}>{prediction?.message || "Need more project data for AI growth prediction"}</p>
      </div>
    );
  }

  const trendColors = {
    strong_growth: C.green,
    moderate_growth: "#34d399",
    stable: C.yellow,
    declining: C.red,
  };
  const trendIcons = {
    strong_growth: "🚀",
    moderate_growth: "📈",
    stable: "➡️",
    declining: "📉",
  };

  const col = trendColors[prediction.trend] || C.muted;

  return (
    <div style={{ ...card, marginBottom: 18, background: `linear-gradient(135deg, ${C.surface}, rgba(16,185,129,0.06))` }}>
      <p style={{ margin: "0 0 16px", fontSize: "0.75rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>🤖 AI Growth Prediction</p>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "2rem", marginBottom: 4 }}>{trendIcons[prediction.trend]}</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800, color: col }}>{prediction.trend.replace(/_/g, " ").toUpperCase()}</div>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12 }}>
            <div style={{ padding: 12, background: "rgba(255,255,255,0.03)", borderRadius: 10, border: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Next Quarter</div>
              <div style={{ fontSize: "1.2rem", fontWeight: 800, color: C.green }}>₹{prediction.predicted_next_quarter_lakhs}L</div>
            </div>
            <div style={{ padding: 12, background: "rgba(255,255,255,0.03)", borderRadius: 10, border: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Monthly Growth</div>
              <div style={{ fontSize: "1.2rem", fontWeight: 800, color: prediction.monthly_growth_rate_pct > 0 ? C.green : C.red }}>
                {prediction.monthly_growth_rate_pct > 0 ? "+" : ""}{prediction.monthly_growth_rate_pct}%
              </div>
            </div>
            <div style={{ padding: 12, background: "rgba(255,255,255,0.03)", borderRadius: 10, border: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Growth/Month</div>
              <div style={{ fontSize: "1.2rem", fontWeight: 800, color: col }}>₹{prediction.slope_per_month_lakhs}L</div>
            </div>
            <div style={{ padding: 12, background: "rgba(255,255,255,0.03)", borderRadius: 10, border: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Confidence</div>
              <div style={{ fontSize: "1.2rem", fontWeight: 800, color: prediction.confidence === "high" ? C.green : prediction.confidence === "medium" ? C.yellow : C.red }}>
                {prediction.confidence.toUpperCase()}
              </div>
            </div>
          </div>
        </div>
      </div>
      <p style={{ margin: "12px 0 0", fontSize: 12, color: C.dimmed, fontStyle: "italic" }}>{prediction.message}</p>
    </div>
  );
}

/* ─── Engineer Assignment ───────────────────────────────────────────────── */
function EngineerAssigner({ projectId, token, onAssigned }) {
  const [engineers, setEngineers] = useState([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const authHeader = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${BACKEND}/admin/engineers`, { headers: authHeader });
        const d = await res.json();
        setEngineers(d.engineers || []);
      } catch { }
    };
    if (token) load();
  }, [token]);

  const assign = async () => {
    if (!selected || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND}/admin/assign`, {
        method: "POST",
        headers: authHeader,
        body: JSON.stringify({ project_id: projectId, engineer_id: Number(selected) }),
      });
      if (res.ok) {
        onAssigned();
        setSelected("");
      }
    } catch { }
    finally { setLoading(false); }
  };

  const GRAD = {
    primary: `linear-gradient(135deg, ${"#7c3aed"}, ${"#2563eb"})`,
    accent:  `linear-gradient(135deg, #a78bfa, #60a5fa)`,
    success: `linear-gradient(135deg, #10b981, #34d399)`,
    warm:    `linear-gradient(135deg, #f59e0b, #ef4444)`,
    hero:    `linear-gradient(160deg, #07071a 0%, #0f0f2e 50%, #07071a 100%)`,
  };

  return (
    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
      <select 
        value={selected} 
        onChange={e => setSelected(e.target.value)}
        style={{ padding: "4px 8px", background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, borderRadius: 6, color: C.text, fontSize: 11, outline: "none" }}
      >
        <option value="">Assign Engineer...</option>
        {engineers.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
      </select>
      <button 
        onClick={assign} 
        disabled={!selected || loading}
        style={{ padding: "4px 10px", background: GRAD.primary, border: "none", borderRadius: 6, color: "#fff", fontSize: 10, fontWeight: 700, cursor: "pointer", opacity: (!selected || loading) ? 0.5 : 1 }}
      >
        {loading ? "..." : "Assign"}
      </button>
    </div>
  );
}

/* ─── Project Table ─────────────────────────────────────────────────────── */
function ProjectTable({ token }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const url = new URL(`${BACKEND}/admin/projects`);
      if (q) url.searchParams.set("q", q);
      if (statusFilter) url.searchParams.set("status", statusFilter);
      url.searchParams.set("offset", String(page * 15));
      url.searchParams.set("limit", "15");
      const res = await fetch(url, { headers: authHeader });
      const d = await res.json();
      setItems(d.items || []);
      setTotal(d.total || 0);
    } catch { }
    finally { setLoading(false); }
  }, [token, q, statusFilter, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / 15));

  const statusColor = s => s === "COMPLETED" ? C.green : s === "IN_PROGRESS" ? C.blue : s === "APPROVED" ? C.yellow : C.dimmed;

  return (
    <div style={{ ...card, marginBottom: 18 }}>
      <p style={{ margin: "0 0 16px", fontSize: "0.75rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>📋 All Projects</p>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14, alignItems: "center" }}>
        <input
          value={q} onChange={e => setQ(e.target.value)}
          placeholder="Search by title or domain..."
          style={{ padding: "8px 12px", background: "rgba(255,255,255,0.06)", border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 13, outline: "none", fontFamily: "Inter,sans-serif", width: 220 }}
        />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          style={{ padding: "8px 12px", background: "rgba(255,255,255,0.06)", border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 12, outline: "none", fontFamily: "Inter,sans-serif", cursor: "pointer" }}>
          <option value="">All Status</option>
          <option value="COMPLETED">Completed</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="APPROVED">Approved</option>
          <option value="DRAFT">Draft</option>
        </select>
        <span style={{ fontSize: 12, color: C.dimmed }}>{total} projects found</span>
      </div>

      {/* Table */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}` }}>
              {["ID", "Title", "Domain", "Status", "Budget (₹L)", "Engineer", "Doc", "Created"].map(h => (
                <th key={h} style={{ padding: "10px 12px", textAlign: "left", fontSize: 11, color: C.dimmed, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && items.length === 0 ? (
              <tr><td colSpan={8} style={{ padding: 20, textAlign: "center", color: C.muted }}>Loading...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={8} style={{ padding: 20, textAlign: "center", color: C.muted }}>No projects found</td></tr>
            ) : items.map((p, i) => (
              <tr key={p.project_id} style={{ borderBottom: `1px solid ${C.border}`, background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                <td style={{ padding: "10px 12px", color: "#a78bfa", fontWeight: 700 }}>#{p.project_id}</td>
                <td style={{ padding: "10px 12px", color: C.text }}>{p.title || "Untitled"}</td>
                <td style={{ padding: "10px 12px", color: C.muted }}>{p.domain}</td>
                <td style={{ padding: "10px 12px" }}>
                  <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: `${statusColor(p.status)}22`, color: statusColor(p.status) }}>{p.status}</span>
                </td>
                <td style={{ padding: "10px 12px", color: C.green, fontWeight: 600 }}>₹{Number(p.budget || 0).toFixed(2)}L</td>
                <td style={{ padding: "10px 12px" }}>
                  {p.assigned_engineer ? (
                    <span style={{ fontSize: 12, color: C.text, fontWeight: 600 }}>👨‍💻 {p.assigned_engineer}</span>
                  ) : p.status !== "DRAFT" ? (
                    <EngineerAssigner projectId={p.project_id} token={token} onAssigned={load} />
                  ) : (
                    <span style={{ fontSize: 11, color: C.dimmed }}>Awaiting Payment</span>
                  )}
                </td>
                <td style={{ padding: "10px 12px" }}>
                  {!["DRAFT", "PENDING_PAYMENT"].includes(p.status) && (
                    <button 
                      onClick={() => window.open(`${BACKEND}/projects/${p.project_id}/invoice`, "_blank")}
                      style={{ background: "none", border: "none", color: "#a78bfa", fontSize: 11, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}
                    >
                      INV
                    </button>
                  )}
                </td>
                <td style={{ padding: "10px 12px", color: C.dimmed, fontSize: 11 }}>{p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
        <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={btnSm}>← Prev</button>
        <span style={{ fontSize: 12, color: C.muted }}>Page {page + 1} of {totalPages}</span>
        <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page + 1 >= totalPages} style={btnSm}>Next →</button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Main Admin Dashboard
   ═══════════════════════════════════════════════════════════════════════════ */
export default function AdminDashboard({ token }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const r = await fetch(`${BACKEND}/admin/stats`, { headers: authHeader });
        const d = await r.json();
        if (r.status === 401) {
          localStorage.removeItem("admin_token");
          localStorage.removeItem("admin_user");
          window.location.reload();
          return;
        }
        if (!r.ok) throw new Error(d.detail || "Failed to load stats");
        setStats(d);
      } catch (e) { setError(e.message); }
      finally { setLoading(false); }
    };
    load();
    // Auto-refresh every 30 seconds
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [token]);

  if (loading && !stats) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <div style={{ display: "inline-block", width: 24, height: 24, border: "3px solid rgba(255,255,255,0.15)", borderTop: "3px solid #a78bfa", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
        <p style={{ color: C.muted, marginTop: 12, fontSize: 13 }}>Loading admin dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ ...card, textAlign: "center", padding: 40 }}>
        <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>❌</div>
        <p style={{ color: C.red, fontSize: 14, margin: 0 }}>{error}</p>
        <p style={{ color: C.dimmed, fontSize: 12, marginTop: 8 }}>Make sure you're logged in as admin</p>
      </div>
    );
  }

  if (!stats) return null;

  // Compute overall margin
  const overallMargin = stats.revenue_total_lakhs > 0
    ? ((stats.profit_total_lakhs / stats.revenue_total_lakhs) * 100).toFixed(1)
    : 0;

  return (
    <div className="fade-in">
      {stats.is_demo && (
        <div style={{ marginBottom: 20, padding: "12px 20px", background: "rgba(37,99,235,0.1)", border: "1px solid rgba(37,99,235,0.2)", borderRadius: 12, display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 20 }}>💡</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#60a5fa" }}>Market Insights Mode Enabled</div>
            <div style={{ fontSize: 11, color: C.muted }}>Showing simulated industry trends and growth projections because there are fewer than 2 completed projects in your database.</div>
          </div>
        </div>
      )}

      {/* ── KPI Cards ────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 20 }}>
        <KPICard icon="📁" label="Total Projects" value={stats.total_projects} color={C.purple} />
        <KPICard icon="✅" label="Completed" value={stats.completed_projects} color={C.green} />
        <KPICard icon="🔄" label="In Progress" value={stats.in_progress_projects} color={C.blue} />
        <KPICard icon="💰" label="Revenue" value={`₹${stats.revenue_total_lakhs}L`} color={C.green} sub={`Pipeline: ₹${stats.pipeline_value_lakhs}L`} />
        <KPICard icon="📈" label="Profit" value={`₹${stats.profit_total_lakhs}L`} color={C.yellow} sub={`Margin: ${overallMargin}%`} />
        <KPICard icon="📊" label="Avg Budget" value={`₹${stats.avg_budget_lakhs}L`} color={C.cyan} />
      </div>

      {/* ── AI Growth Prediction ──────────────────────────────────────── */}
      <GrowthCard prediction={stats.growth_prediction} />

      {/* ── Charts Row ────────────────────────────────────────────────── */}
      <div className="grid-1-mobile" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(400px,1fr))", gap: 18 }}>
        {/* Revenue Trend Line Chart */}
        <LineChart
          data={stats.monthly_trend}
          title="📈 Monthly Revenue Trend"
          predictions={stats.growth_prediction?.predictions_next_3_months}
        />

        {/* Revenue by Domain Donut */}
        <DonutChart data={stats.top_domains} title="🎯 Revenue by Domain" />
      </div>

      {/* ── Revenue by Domain Bar Chart ───────────────────────────────── */}
      <BarChart
        data={stats.top_domains}
        valueKey="revenue"
        labelKey="domain"
        title="📊 Revenue by Domain (Detailed)"
        colorArr={DOMAIN_COLORS}
      />

      {/* ── Sprint Health ─────────────────────────────────────────────── */}
      <div style={{ ...card, marginBottom: 18 }}>
        <p style={{ margin: "0 0 16px", fontSize: "0.75rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>跑 Sprint Health</p>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {[
            { label: "Total Sprints", val: stats.sprint_health.total, color: C.muted, icon: "📋" },
            { label: "Completed", val: stats.sprint_health.completed, color: C.green, icon: "✅" },
            { label: "High Risk", val: stats.sprint_health.high_risk, color: C.red, icon: "🚨" },
            { label: "Completion Rate", val: `${stats.sprint_health.completion_rate}%`, color: C.blue, icon: "📊" },
          ].map(s => (
            <div key={s.label} style={{ flex: "1 1 120px", padding: "14px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 10, border: `1px solid ${C.border}`, textAlign: "center" }}>
              <div style={{ fontSize: "1.1rem", marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, color: s.color }}>{s.val}</div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Team Stats ────────────────────────────────────────────────── */}
      <div style={{ ...card, marginBottom: 18 }}>
        <p style={{ margin: "0 0 16px", fontSize: "0.75rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>👥 Team</p>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {[
            { label: "Total Users", val: stats.user_stats.total, color: C.muted, icon: "👥" },
            { label: "Customers", val: stats.user_stats.customers, color: C.blue, icon: "👤" },
            { label: "Engineers", val: stats.user_stats.engineers, color: C.purple, icon: "⚙️" },
          ].map(s => (
            <div key={s.label} style={{ flex: "1 1 120px", padding: "14px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 10, border: `1px solid ${C.border}`, textAlign: "center" }}>
              <div style={{ fontSize: "1.1rem", marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, color: s.color }}>{s.val}</div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Projects Table ────────────────────────────────────────────── */}
      <ProjectTable token={token} />
    </div>
  );
}
