import { useState, useCallback, useRef, useEffect, useMemo } from "react";

const BACKEND = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
const AI_SERVICE = process.env.REACT_APP_AI_SERVICE_URL || "http://localhost:9000";

/* ─── Global Styles injected once ─────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; background: #07071a; font-family: Inter, sans-serif; }

  /* ── Keyframes ─────────────────────────────── */
  @keyframes spin    { to { transform: rotate(360deg); } }
  @keyframes fadeIn  { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
  @keyframes fadeUp  { from { opacity:0; transform:translateY(28px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse   { 0%,100%{opacity:1} 50%{opacity:0.4} }
  @keyframes slideIn { from { opacity:0; transform:translateX(-16px); } to { opacity:1; transform:translateX(0); } }
  @keyframes float   { 0%,100%{transform:translateY(0);} 50%{transform:translateY(-10px);} }
  @keyframes glow    { 0%,100%{opacity:0.5;} 50%{opacity:1;} }
  @keyframes dot     { 0%,80%,100%{transform:scale(0)} 40%{transform:scale(1)} }
  @keyframes shimmer { 0% { background-position: -600px 0 } 100% { background-position: 600px 0 } }
  @keyframes orb     { 0%{transform:translate(0,0) scale(1);} 50%{transform:translate(40px,-30px) scale(1.1);} 100%{transform:translate(0,0) scale(1);} }
  @keyframes borderGlow { 0%,100%{border-color:rgba(124,58,237,0.3);} 50%{border-color:rgba(124,58,237,0.7);} }
  @keyframes countUp { from{opacity:0;transform:scale(0.8);} to{opacity:1;transform:scale(1);} }
  @keyframes pulseSubtle { 0%,100%{transform:scale(1); opacity:1;} 50%{transform:scale(1.02); opacity:0.9;} }
  @keyframes reveal { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
  @keyframes slideRight { from { transform: translateX(-20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
  @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @keyframes dropIn { from { opacity: 0; transform: translateY(-10px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }

  /* ── Responsive Utils ──────────────────────── */
  .container { width: 100%; max-width: 1600px; margin: 0 auto; padding: 0 40px; }
  @media (max-width: 768px) {
    .container { padding: 0 20px; }
    .hide-mobile { display: none !important; }
    .hide-desktop { display: block !important; }
    .full-mobile { width: 100% !important; max-width: 100% !important; margin-left: 0 !important; margin-right: 0 !important; }
    .grid-1-mobile { grid-template-columns: 1fr !important; }
    .p-sm-mobile { padding: 16px !important; }
    .flex-col-mobile { flex-direction: column !important; }
    .gap-sm-mobile { gap: 12px !important; }
    .main-content { padding: 16px !important; }
  }
  @media (min-width: 769px) {
    .hide-desktop { display: none !important; }
  }

  /* ── Scrollbar ─────────────────────────────── */
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(124,58,237,0.25); border-radius: 10px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(124,58,237,0.45); }

  /* ── Utility classes ───────────────────────── */
  html { scroll-behavior: smooth; }
  .fade-in   { animation: fadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1); }
  .fade-up   { animation: fadeUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) both; }
  .scale-in  { animation: scaleIn 0.5s cubic-bezier(0.4, 0, 0.2, 1) both; }
  .float-el  { animation: float 4s ease-in-out infinite; }
  .reveal    { animation: reveal 0.8s cubic-bezier(0.77, 0, 0.175, 1); }
  .slide-right { animation: slideRight 0.5s cubic-bezier(0.4, 0, 0.2, 1) both; }
  .chat-bubble-in { animation: slideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .sr-only   { position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0; }

  /* ── Tab navigation ─────────────────────────── */
  .tab-btn { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); position: relative; }
  .tab-btn::after { content:''; position:absolute; bottom:0; left:50%; right:50%; height:3px; background:linear-gradient(90deg,#7c3aed,#2563eb); border-radius:3px; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .tab-btn.active::after { left:12px; right:12px; }
  .tab-btn:hover { background: rgba(124,58,237,0.1) !important; transform: translateY(-1px); }

  /* ── Package cards ───────────────────────────── */
  .pkg-card { transition: all 0.5s cubic-bezier(0.2, 1, 0.2, 1); cursor: pointer; border: 1px solid rgba(255,255,255,0.08); position: relative; overflow: hidden; }
  .pkg-card::before { content: ''; position: absolute; top: 0; left: -100%; width: 100%; height: 100%; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent); transition: 0.5s; }
  .pkg-card:hover::before { left: 100%; }
  .pkg-card:hover { transform: translateY(-12px) scale(1.02); box-shadow: 0 40px 80px rgba(0,0,0,0.6), 0 0 30px rgba(124,58,237,0.25); border-color: rgba(124,58,237,0.4); }
  .pkg-card.selected { border-color: #7c3aed; background: rgba(124,58,237,0.08); box-shadow: 0 0 30px rgba(124,58,237,0.25); }

  /* ── Generic cards ───────────────────────────── */
  .card-hover { transition: all 0.4s cubic-bezier(0.2, 1, 0.2, 1); }
  .card-hover:hover { transform: translateY(-8px); box-shadow: 0 30px 60px rgba(0,0,0,0.5), 0 0 20px rgba(124,58,237,0.2); border-color: rgba(255,255,255,0.2) !important; }

  /* ── Domain badge ────────────────────────────── */
  .domain-chip { transition: all 0.3s; cursor: default; border: 1px solid rgba(255,255,255,0.1); }
  .domain-chip:hover { transform: scale(1.08); box-shadow: 0 8px 24px rgba(124,58,237,0.3); border-color: rgba(124,58,237,0.4); }

  /* ── Buttons ─────────────────────────────────── */
  .btn-primary { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .btn-primary:hover:not(:disabled) { transform: translateY(-3px) scale(1.02); box-shadow: 0 12px 32px rgba(124,58,237,0.5); }
  .btn-primary:active:not(:disabled) { transform: translateY(-1px) scale(0.98); }
  .btn-sec { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .btn-sec:hover:not(:disabled) { background: rgba(255,255,255,0.1) !important; transform: translateY(-2px); border-color: rgba(255,255,255,0.25) !important; }

  /* ── Grid / Skeletons ────────────────────────── */
  .grid { display:grid; gap:20px; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); }
  .skeleton { background: linear-gradient(90deg,rgba(255,255,255,0.03) 25%,rgba(255,255,255,0.07) 37%,rgba(255,255,255,0.03) 63%); background-size:600px 100%; animation:shimmer 1.6s infinite; border-radius:16px; }

  /* ── Input range ─────────────────────────────── */
  input[type=range] { accent-color: #7c3aed; width:100%; height: 6px; border-radius: 10px; }

  /* ── Phase roadmap timeline ──────────────────── */
  .phase-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); border-left: 4px solid transparent; }
  .phase-card:hover { transform: translateX(8px); background: rgba(255,255,255,0.05) !important; border-left-color: #7c3aed; }

  /* ── Sidebar Layout ────────────────────────── */
  .layout-wrapper { display: flex; min-height: 100vh; background: #07071a; }
  .sidebar { 
    width: 280px; height: 100vh; position: fixed; left: 0; top: 0; 
    background: rgba(10,10,35,0.8); backdrop-filter: blur(30px);
    border-right: 1px solid rgba(255,255,255,0.08); 
    display: flex; flex-direction: column; z-index: 300;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .main-content { flex: 1; margin-left: 280px; min-width: 0; padding: 40px; }

  @media (max-width: 1024px) {
    .sidebar { width: 80px; }
    .sidebar .nav-label { display: none; }
    .sidebar .logo-text { display: none; }
    .main-content { margin-left: 80px; padding: 30px; }
  }

  @media (max-width: 768px) {
    .sidebar { transform: translateX(-100%); width: 280px; }
    .sidebar.open { transform: translateX(0); }
    .main-content { margin-left: 0; padding: 20px; padding-top: 80px; }
    .mobile-header { display: flex !important; }
  }

  .nav-item {
    display: flex; align-items: center; gap: 14px; padding: 14px 20px;
    margin: 4px 12px; border-radius: 16px; cursor: pointer;
    color: #94a3b8; font-weight: 600; font-size: 14px;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    border: 1px solid transparent;
  }
  .nav-item:hover { background: rgba(255,255,255,0.05); color: #fff; }
  .nav-item.active { 
    background: linear-gradient(135deg, rgba(124,58,237,0.15), rgba(37,99,235,0.15));
    border-color: rgba(124,58,237,0.3); color: #c4b5fd;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
  }

  .mobile-header {
    display: none; position: fixed; top: 0; left: 0; right: 0; height: 70px;
    background: rgba(7,7,26,0.85); backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(255,255,255,0.08);
    z-index: 250; align-items: center; padding: 0 20px;
    justify-content: space-between;
  }

  .header-desktop {
    height: 80px; display: flex; align-items: center; justify-content: flex-end;
    padding: 0 40px; background: rgba(7,7,26,0.4); backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(255,255,255,0.05);
    position: sticky; top: 0; z-index: 200;
  }

  /* ── Stat number animate ─────────────────────── */
  .stat-num { animation: countUp 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both; }

  /* ── Select & Options Styling ───────────────── */
  select { 
    background-color: #0a0a1a !important; 
    color: #eaeaf5 !important; 
    border: 1px solid rgba(255,255,255,0.1) !important;
    border-radius: 12px !important;
    padding: 12px 16px !important;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='%237c3aed' viewBox='0 0 16 16'%3E%3Cpath d='M7.247 11.14 2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 16px center;
    cursor: pointer;
    outline: none;
    transition: 0.3s;
  }
  select:focus { border-color: #7c3aed !important; box-shadow: 0 0 0 4px rgba(124,58,237,0.1); }
  option { background-color: #0a0a1a; color: #eaeaf5; padding: 12px; }
`;

/* ─── Design Tokens ────────────────────────────────────────────────────────── */
const C = {
  bg: "#07071a",
  bgDeep: "#050512",
  surface: "rgba(255,255,255,0.04)",
  surfaceElev: "rgba(255,255,255,0.07)",
  surfaceHover: "rgba(255,255,255,0.09)",
  border: "rgba(255,255,255,0.08)",
  borderBright: "rgba(255,255,255,0.14)",
  purple: "#7c3aed",
  purpleLight: "#a78bfa",
  blue: "#2563eb",
  blueLight: "#60a5fa",
  green: "#10b981",
  greenLight: "#34d399",
  yellow: "#f59e0b",
  red: "#ef4444",
  text: "#eaeaf5",
  muted: "#94a3b8",
  dimmed: "#5a6882",
};

const GRAD = {
  primary: `linear-gradient(135deg, ${"#7c3aed"}, ${"#2563eb"})`,
  accent:  `linear-gradient(135deg, #a78bfa, #60a5fa)`,
  success: `linear-gradient(135deg, #10b981, #34d399)`,
  warm:    `linear-gradient(135deg, #f59e0b, #ef4444)`,
  hero:    `linear-gradient(160deg, #07071a 0%, #0f0f2e 50%, #07071a 100%)`,
};

const S = {
  root: { minHeight: "100vh", background: GRAD.hero, fontFamily: "Inter,sans-serif", color: C.text },
  card: {
    background: "rgba(255,255,255,0.035)",
    border: `1px solid ${C.border}`,
    borderRadius: 18,
    padding: "24px 28px",
    marginBottom: 20,
    backdropFilter: "blur(20px)",
    boxShadow: "0 4px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05)",
  },
  cardElevated: {
    background: "rgba(255,255,255,0.06)",
    border: `1px solid ${C.borderBright}`,
    borderRadius: 18,
    padding: "24px 28px",
    backdropFilter: "blur(24px)",
    boxShadow: "0 8px 50px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)",
  },
  input: {
    width: "100%", padding: "12px 16px",
    background: "rgba(0,0,0,0.3)",
    border: `1px solid ${C.border}`,
    borderRadius: 12, color: C.text, fontSize: 14, outline: "none",
    fontFamily: "Inter,sans-serif", boxSizing: "border-box",
    transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
  },
  textarea: {
    width: "100%", padding: "14px 16px",
    background: "rgba(0,0,0,0.3)",
    border: `1px solid ${C.border}`,
    borderRadius: 12, color: C.text, fontSize: 14, resize: "vertical",
    outline: "none", fontFamily: "Inter,sans-serif", lineHeight: 1.7, boxSizing: "border-box",
    transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
  },
  label: { fontSize: "0.78rem", color: C.muted, marginBottom: 7, display: "block", fontWeight: 600, letterSpacing: "0.03em", textTransform: "uppercase" },
  btn: {
    padding: "12px 28px",
    background: GRAD.primary,
    border: "none", borderRadius: 12, color: "#fff",
    fontWeight: 700, fontSize: 14, cursor: "pointer",
    boxShadow: "0 4px 20px rgba(124,58,237,0.4)",
    fontFamily: "Inter,sans-serif", transition: "all 0.2s",
  },
  btnSec: {
    padding: "10px 20px",
    background: "rgba(255,255,255,0.06)",
    border: `1px solid ${C.borderBright}`,
    borderRadius: 10, color: "#c4b5fd",
    fontWeight: 600, fontSize: 13, cursor: "pointer",
    fontFamily: "Inter,sans-serif", transition: "all 0.2s",
  },
  spinner: { display: "inline-block", width: 18, height: 18, border: "2px solid rgba(255,255,255,0.2)", borderTop: "2px solid #fff", borderRadius: "50%", animation: "spin 0.7s linear infinite", verticalAlign: "middle", marginRight: 8 },
  chip: { display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 13px", borderRadius: 999, background: "rgba(167,139,250,0.12)", border: "1px solid rgba(167,139,250,0.28)", color: "#c4b5fd", fontSize: 12, fontWeight: 600, margin: "4px 4px 0 0" },
  badge: (level) => ({ display: "inline-block", padding: "4px 13px", borderRadius: 999, fontWeight: 700, fontSize: 11, background: level === "HIGH" ? "rgba(239,68,68,0.15)" : level === "MEDIUM" ? "rgba(245,158,11,0.15)" : "rgba(16,185,129,0.15)", color: level === "HIGH" ? C.red : level === "MEDIUM" ? C.yellow : C.green, border: `1px solid ${level === "HIGH" ? C.red : level === "MEDIUM" ? C.yellow : C.green}44` }),
  confBar: { height: 7, borderRadius: 999, background: "rgba(255,255,255,0.07)", margin: "6px 0 14px", overflow: "hidden" },
  confFill: (pct, col) => ({ height: "100%", width: `${Math.min(pct * 100, 100)}%`, background: col || GRAD.primary, borderRadius: 999, transition: "width 1s cubic-bezier(0.34,1.56,0.64,1)" }),
};

/* ─── Domain icon map ───────────────────────────────────────────────────────── */
const DOMAIN_ICONS = {
  "E-commerce": "🛍️", "Food Platform": "🍔", "FinTech": "💳", "Healthcare": "🏥",
  "Education": "📚", "SaaS": "☁️", "Logistics": "🚚", "Real Estate": "🏠",
  "Social Media": "📱", "Gaming": "🎮", "Cybersecurity": "🛡️", "Travel & Hospitality": "✈️",
  "IoT & Smart Systems": "⚡", "HR & Workforce": "👥", "AI & Machine Learning": "🤖",
  "CRM & Sales": "📊", "Media & OTT": "🎬", "LegalTech": "⚖️", "AgriTech": "🌾",
  "Manufacturing & ERP": "🏭", "Blockchain & Web3": "🔗", "Supply Chain": "📦",
};

/* ─── Helpers ──────────────────────────────────────────────────────────────── */
function Spinner() { return <span style={S.spinner} />; }
function Card({ title, children, style }) {
  return <div style={{ ...S.card, ...style }}>{title && <p style={{ margin: "0 0 16px", fontSize: "0.78rem", fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>{title}</p>}{children}</div>;
}
function TagInput({ tags, onChange }) {
  const [val, setVal] = useState("");
  const add = () => { const t = val.trim().toLowerCase(); if (t && !tags.includes(t)) onChange([...tags, t]); setVal(""); };
  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <input value={val} onChange={e => setVal(e.target.value)} onKeyDown={e => e.key === "Enter" && (e.preventDefault(), add())} placeholder='e.g. payment, analytics (press Enter)' style={{ ...S.input, flex: 1 }} />
        <button onClick={add} style={S.btnSec}>+ Add</button>
      </div>
      <div>{tags.map((t, i) => <span key={i} style={S.chip}>{t}<span onClick={() => onChange(tags.filter((_, j) => j !== i))} style={{ cursor: "pointer", color: C.red, fontWeight: 900, marginLeft: 4 }}>✕</span></span>)}</div>
    </div>
  );
}

/* ─── Image Viewer (Zoom + Download) ──────────────────────────────────────── */
function ImageViewer({ src, title, alt }) {
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [lastTouchDist, setLastTouchDist] = useState(0);
  const containerRef = useRef(null);
  const imgRef = useRef(null);

  const download = async () => {
    try {
      const res = await fetch(src);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.replace(/\s+/g, "_").toLowerCase()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { alert("Download failed — try right-clicking the image."); }
  };

  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setZoom(z => Math.min(5, Math.max(0.1, z - e.deltaY * 0.002)));
    } else {
      setPos(p => ({
        x: p.x - (e.shiftKey ? e.deltaY : e.deltaX) * 0.5,
        y: p.y - (e.shiftKey ? 0 : e.deltaY) * 0.5
      }));
    }
  };

  const onMouseDown = (e) => {
    if (e.button !== 0) return;
    setIsPanning(true);
    setStartPos({ x: e.clientX - pos.x, y: e.clientY - pos.y });
  };

  const onMouseMove = (e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      setMousePos({ x: Math.round(e.clientX - rect.left), y: Math.round(e.clientY - rect.top) });
    }
    if (!isPanning) return;
    setPos({ x: e.clientX - startPos.x, y: e.clientY - startPos.y });
  };

  const onMouseUp = () => setIsPanning(false);

  // Touch Support
  const onTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsPanning(true);
      setStartPos({ x: e.touches[0].clientX - pos.x, y: e.touches[0].clientY - pos.y });
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      setLastTouchDist(dist);
    }
  };

  const onTouchMove = (e) => {
    if (e.touches.length === 1 && isPanning) {
      setPos({ x: e.touches[0].clientX - startPos.x, y: e.touches[0].clientY - startPos.y });
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (lastTouchDist > 0) {
        const delta = dist / lastTouchDist;
        setZoom(z => Math.min(5, Math.max(0.1, z * delta)));
      }
      setLastTouchDist(dist);
    }
  };

  const fitToScreen = () => {
    if (!containerRef.current || !imgRef.current) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    const iw = imgRef.current.naturalWidth || 800;
    const ih = imgRef.current.naturalHeight || 600;
    const scale = Math.min(cw / iw, ch / ih) * 0.9;
    setZoom(scale);
    setPos({ x: 0, y: 0 });
  };

  useEffect(() => {
    const el = containerRef.current;
    if (el) el.addEventListener("wheel", handleWheel, { passive: false });
    return () => { if (el) el.removeEventListener("wheel", handleWheel); };
  }, []);

  return (
    <div style={{ position: "relative" }} className="fade-in">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(124,58,237,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, border: "1px solid rgba(124,58,237,0.3)" }}>🏗️</div>
          <div>
            <span style={{ fontSize: 14, fontWeight: 800, color: C.text, display: "block" }}>{title}</span>
            <span style={{ fontSize: 10, color: C.dimmed, fontWeight: 600 }}>X: {mousePos.x} Y: {mousePos.y} | Zoom: {Math.round(zoom * 100)}%</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.05)", borderRadius: 12, padding: "6px 12px", border: `1px solid ${C.borderBright}` }}>
            <span style={{ fontSize: 12, color: C.muted }}>Zoom</span>
            <input type="range" min="0.1" max="3" step="0.01" value={zoom} onChange={e => setZoom(parseFloat(e.target.value))} style={{ width: 80, height: 4 }} />
          </div>
          <div style={{ display: "flex", background: "rgba(255,255,255,0.05)", borderRadius: 10, padding: 4, border: `1px solid ${C.borderBright}` }}>
            <button className="btn-hover" onClick={() => setZoom(z => Math.max(0.1, z - 0.2))} style={{ ...S.btnSec, border: "none", padding: "6px 10px", background: "transparent", color: C.text }}>−</button>
            <button className="btn-hover" onClick={() => setZoom(z => Math.min(5, z + 0.2))} style={{ ...S.btnSec, border: "none", padding: "6px 10px", background: "transparent", color: C.text }}>+</button>
          </div>
          <button className="btn-sec" onClick={fitToScreen} style={{ ...S.btnSec, padding: "8px 14px", fontSize: 12 }}>Fit</button>
          <button className="btn-sec" onClick={() => { setZoom(1); setPos({ x: 0, y: 0 }); }} style={{ ...S.btnSec, padding: "8px 14px", fontSize: 12 }}>1:1</button>
          <button className="btn-primary" onClick={download} style={{ ...S.btn, padding: "8px 18px", fontSize: 13 }}>⬇ Save</button>
        </div>
      </div>
      
      <div 
        ref={containerRef} 
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onMouseUp}
        style={{ 
          overflow: "hidden", 
          borderRadius: 24, 
          border: `1px solid ${C.borderBright}`, 
          background: "#050512", 
          height: "65vh", 
          cursor: isPanning ? "grabbing" : "crosshair",
          position: "relative",
          boxShadow: "inset 0 0 60px rgba(0,0,0,0.6), 0 20px 50px rgba(0,0,0,0.3)",
          touchAction: "none"
        }}
      >
        <div style={{ position: "absolute", top: mousePos.y, left: 0, right: 0, height: 1, background: "rgba(124,58,237,0.2)", pointerEvents: "none", zIndex: 10 }} />
        <div style={{ position: "absolute", left: mousePos.x, top: 0, bottom: 0, width: 1, background: "rgba(124,58,237,0.2)", pointerEvents: "none", zIndex: 10 }} />

        <div style={{ 
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px)) scale(${zoom})`, 
          transition: isPanning ? "none" : "transform 0.3s cubic-bezier(0.2, 0, 0, 1)",
          transformOrigin: "center",
          width: "auto",
          display: "flex",
          justifyContent: "center"
        }}>
          <img 
            ref={imgRef}
            src={src} 
            alt={alt} 
            draggable={false}
            onLoad={fitToScreen}
            style={{ 
              maxWidth: "none", 
              height: "auto", 
              borderRadius: 4,
              boxShadow: "0 30px 90px rgba(0,0,0,0.9)",
              pointerEvents: "none"
            }} 
          />
        </div>
        
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(124,58,237,0.1) 1px, transparent 1px)", backgroundSize: "40px 40px", pointerEvents: "none", opacity: 0.6 }} />
      </div>
      
      <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 14, flexWrap: "wrap" }}>
        <p style={{ fontSize: 11, color: C.dimmed, display: "flex", alignItems: "center", gap: 6 }}><span style={{ color: C.purpleLight }}>🖱️</span> <strong>Ctrl+Scroll</strong> / <strong>Pinch</strong> to Zoom</p>
        <p style={{ fontSize: 11, color: C.dimmed, display: "flex", alignItems: "center", gap: 6 }}><span style={{ color: C.purpleLight }}>🖐️</span> <strong>Drag</strong> to Pan</p>
        <p style={{ fontSize: 11, color: C.dimmed, display: "flex", alignItems: "center", gap: 6 }}><span style={{ color: C.purpleLight }}>📍</span> <strong>Point</strong> to inspect</p>
      </div>
    </div>
  );
}

/* ─── AI Chat Panel ────────────────────────────────────────────────────────── */
function ChatPanel({ context, token, onContactStaff }) {
  const [messages, setMessages] = useState([
    { role: "ai", text: "👋 Hi! I'm NegotiAI. I can help you negotiate the best package for your project. What would you like to discuss — pricing, features, or timeline?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `session_${Date.now()}`);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages(m => [...m, { role: "user", text: userMsg }]);
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND}/projects/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ session_id: sessionId, message: userMsg, context }),
      });
      const data = await res.json();
      setMessages(m => [...m, { role: "ai", text: data.reply || "Sorry, I couldn't process that." }]);
      
      // If AI detects the user wants to contact staff, or after a few messages, offer a contact button
      if (data.reply.toLowerCase().includes("contact") || data.reply.toLowerCase().includes("staff") || data.reply.toLowerCase().includes("expert")) {
          setMessages(m => [...m, { role: "ai", type: "action", text: "Would you like to have our project experts contact you directly to discuss this further?" }]);
      }
    } catch {
      setMessages(m => [...m, { role: "ai", text: "Network error — please check the connection." }]);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: 440 }}>
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, padding: "4px 0 8px" }}>
        {messages.map((msg, i) => (
          <div key={i} className="chat-bubble-in" style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
            <div style={{
              maxWidth: "78%", padding: "12px 16px", borderRadius: msg.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
              background: msg.role === "user" ? `linear-gradient(135deg,${C.blue},${C.purple})` : "rgba(255,255,255,0.07)",
              border: `1px solid ${msg.role === "user" ? "transparent" : C.border}`,
              fontSize: 13, lineHeight: 1.6, color: C.text, whiteSpace: "pre-wrap"
            }}>
              {msg.role === "ai" && <span style={{ fontSize: 11, color: "#a78bfa", fontWeight: 700, display: "block", marginBottom: 4 }}>🤖 NegotiAI</span>}
              {msg.text}
              {msg.type === "action" && (
                  <div style={{ marginTop: 12 }}>
                      <button onClick={onContactStaff} className="btn-hover" style={{ ...S.btn, padding: "8px 16px", fontSize: 12, background: GRAD.accent }}>
                          📞 Yes, Contact Staff
                      </button>
                  </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", justifyContent: "flex-start" }}>
            <div style={{ padding: "12px 18px", borderRadius: "18px 18px 18px 4px", background: "rgba(255,255,255,0.07)", border: `1px solid ${C.border}` }}>
              <span style={{ fontSize: 11, color: "#a78bfa", fontWeight: 700, display: "block", marginBottom: 6 }}>🤖 NegotiAI</span>
              <div style={{ display: "flex", gap: 4 }}>
                {[0, 1, 2].map(d => <div key={d} style={{ width: 7, height: 7, borderRadius: "50%", background: "#a78bfa", animation: `dot 1.4s ${d * 0.16}s infinite ease-in-out` }} />)}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12, borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
        <button onClick={onContactStaff} title="Contact human staff" style={{ ...S.btnSec, padding: "8px 12px", border: "none" }}>👨‍💼</button>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
          placeholder="Ask about pricing, features, tradeoffs..." style={{ ...S.input, flex: 1 }} />
        <button onClick={send} disabled={loading || !input.trim()} style={{ ...S.btn, padding: "10px 20px", opacity: loading || !input.trim() ? 0.5 : 1 }}>
          {loading ? <Spinner /> : "Send ↑"}
        </button>
      </div>
    </div>
  );
}

/* ─── Payment Checkout ─────────────────────────────────────────────────────── */
function PaymentCheckout({ projectId, amount, domain, pkgName, features, timelineWeeks, token, onSuccess, onCancel }) {
  const [step, setStep] = useState("checkout"); // checkout | processing | success
  const [method, setMethod] = useState("card");
  const [orderId, setOrderId] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const [cardForm, setCardForm] = useState({ number: "", expiry: "", cvv: "", name: "" });
  const authHeader = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

  const processPayment = async () => {
    setError(""); setStep("processing");
    try {
      // 1. Create payment order
      const orderRes = await fetch(`${BACKEND}/payments/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ project_id: projectId, amount }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) throw new Error(orderData.detail || "Failed to create order");
      setOrderId(orderData.order_id);

      // Simulate processing delay
      await new Promise(r => setTimeout(r, 2000));

      // 2. Verify payment
      const verifyRes = await fetch(`${BACKEND}/payments/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ order_id: orderData.order_id, payment_method: method }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.detail || "Payment verification failed");

      setReceipt(verifyData);
      setStep("success");
    } catch (e) {
      setError(e.message);
      setStep("checkout");
    }
  };

  const handleComplete = async () => {
    // Generate roadmap & sprints after payment success
    try {
      const rmRes = await fetch(`${BACKEND}/projects/roadmap`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ domain, features, timeline_weeks: timelineWeeks }),
      });
      const rmData = await rmRes.json();
      const sprintsAligned = rmData?.roadmap?.sprints || [];
      if (sprintsAligned.length > 0) {
        await fetch(`${BACKEND}/sprints/init`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeader },
          body: JSON.stringify({ project_id: projectId, sprints: sprintsAligned }),
        });
      }
    } catch { }
    onSuccess(receipt);
  };

  const METHODS = [
    { id: "card", label: "💳 Credit / Debit Card", desc: "Visa, Mastercard, RuPay" },
    { id: "upi", label: "📱 UPI", desc: "Google Pay, PhonePe, Paytm" },
    { id: "netbanking", label: "🏦 Net Banking", desc: "All major banks" },
  ];

  // Processing screen
  if (step === "processing") return (
    <div style={{ textAlign: "center", padding: 60 }}>
      <div style={{ width: 60, height: 60, margin: "0 auto 20px", borderRadius: "50%", border: `4px solid ${C.border}`, borderTopColor: C.purple, animation: "spin 1s linear infinite" }} />
      <h3 style={{ margin: "0 0 8px", fontSize: "1.3rem", fontWeight: 800, color: C.text }}>Processing Payment...</h3>
      <p style={{ margin: 0, color: C.muted, fontSize: 14 }}>Verifying payment via {method.toUpperCase()}</p>
      <p style={{ margin: "12px 0 0", color: C.dimmed, fontSize: 12 }}>Order: {orderId}</p>
    </div>
  );

  // Success screen
  if (step === "success" && receipt) return (
    <div className="fade-in" style={{ textAlign: "center" }}>
      <div style={{ width: 80, height: 80, margin: "0 auto 20px", borderRadius: "50%", background: "rgba(16,185,129,0.12)", border: `2px solid ${C.green}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40 }}>✅</div>
      <h3 style={{ margin: "0 0 8px", fontSize: "1.5rem", fontWeight: 900, color: C.green }}>Payment Successful!</h3>
      <p style={{ margin: "0 0 24px", color: C.muted, fontSize: 14 }}>Your project has been confirmed and is now active.</p>

      <div style={{ ...S.card, textAlign: "left", maxWidth: 440, margin: "0 auto 24px" }}>
        <p style={{ margin: "0 0 14px", fontSize: 12, fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>📄 Payment Receipt</p>
        {[
          ["Transaction ID", receipt.transaction_id],
          ["Order ID", receipt.order_id],
          ["Amount", `₹${receipt.amount}L`],
          ["Payment Method", (receipt.payment_method || "").toUpperCase()],
          ["Project ID", `#${receipt.project_id}`],
          ["Date", receipt.completed_at ? new Date(receipt.completed_at).toLocaleString() : new Date().toLocaleString()],
        ].map(([l, v]) => (
          <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
            <span style={{ color: C.muted }}>{l}</span>
            <span style={{ color: C.text, fontWeight: 600 }}>{v}</span>
          </div>
        ))}
      </div>

      <button onClick={handleComplete} style={{ ...S.btn, padding: "14px 36px", fontSize: 15 }}>Continue to Dashboard →</button>
    </div>
  );

  // Checkout form
  return (
    <div className="fade-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 800, background: `linear-gradient(90deg,#a78bfa,#60a5fa)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>💳 Secure Checkout</h3>
        <button onClick={onCancel} style={{ ...S.btnSec, padding: "6px 14px", fontSize: 12 }}>← Back</button>
      </div>

      {/* Order Summary */}
      <div style={{ ...S.card, background: "rgba(124,58,237,0.06)", border: "1px solid rgba(124,58,237,0.2)" }}>
        <p style={{ margin: "0 0 12px", fontSize: 12, fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>🛒 Order Summary</p>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: C.text }}>{domain} — {pkgName} Package</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>Project #{projectId} · {timelineWeeks} weeks timeline</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: 900, color: C.green }}>₹{amount}L</div>
            <div style={{ fontSize: 11, color: C.dimmed }}>Total Amount</div>
          </div>
        </div>
      </div>

      {/* Payment Method */}
      <div style={{ ...S.card }}>
        <p style={{ margin: "0 0 14px", fontSize: 12, fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>Select Payment Method</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {METHODS.map(m => (
            <div key={m.id} onClick={() => setMethod(m.id)} style={{
              padding: "14px 18px", borderRadius: 12, cursor: "pointer",
              background: method === m.id ? "rgba(124,58,237,0.1)" : "rgba(255,255,255,0.03)",
              border: `2px solid ${method === m.id ? C.purple : C.border}`,
              display: "flex", alignItems: "center", justifyContent: "space-between",
              transition: "all 0.2s",
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: method === m.id ? "#c4b5fd" : C.text }}>{m.label}</div>
                <div style={{ fontSize: 12, color: C.dimmed, marginTop: 2 }}>{m.desc}</div>
              </div>
              <div style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${method === m.id ? C.purple : C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {method === m.id && <div style={{ width: 10, height: 10, borderRadius: "50%", background: C.purple }} />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Card Form */}
      {method === "card" && (
        <div style={{ ...S.card }}>
          <p style={{ margin: "0 0 14px", fontSize: 12, fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>Card Details</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <label style={S.label}>Cardholder Name</label>
              <input value={cardForm.name} onChange={e => setCardForm({...cardForm, name: e.target.value})} placeholder="John Smith" style={S.input} />
            </div>
            <div>
              <label style={S.label}>Card Number</label>
              <input value={cardForm.number} onChange={e => setCardForm({...cardForm, number: e.target.value.replace(/\D/g,'').replace(/(\d{4})/g,'$1 ').trim().slice(0,19)})} placeholder="4242 4242 4242 4242" style={S.input} maxLength={19} />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={S.label}>Expiry</label>
                <input value={cardForm.expiry} onChange={e => {
                  let v = e.target.value.replace(/\D/g,'');
                  if (v.length >= 2) v = v.slice(0,2) + '/' + v.slice(2,4);
                  setCardForm({...cardForm, expiry: v});
                }} placeholder="MM/YY" style={S.input} maxLength={5} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={S.label}>CVV</label>
                <input type="password" value={cardForm.cvv} onChange={e => setCardForm({...cardForm, cvv: e.target.value.replace(/\D/g,'').slice(0,3)})} placeholder="•••" style={S.input} maxLength={3} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPI Form */}
      {method === "upi" && (
        <div style={{ ...S.card }}>
          <p style={{ margin: "0 0 14px", fontSize: 12, fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>UPI Payment</p>
          <label style={S.label}>UPI ID</label>
          <input placeholder="yourname@upi" style={S.input} />
        </div>
      )}

      {/* NetBanking */}
      {method === "netbanking" && (
        <div style={{ ...S.card }}>
          <p style={{ margin: "0 0 14px", fontSize: 12, fontWeight: 700, color: "#c4b5fd", textTransform: "uppercase", letterSpacing: "0.08em" }}>Net Banking</p>
          <label style={S.label}>Select Bank</label>
          <select style={{ ...S.input, cursor: "pointer" }}>
            <option>State Bank of India</option>
            <option>HDFC Bank</option>
            <option>ICICI Bank</option>
            <option>Axis Bank</option>
            <option>Kotak Mahindra Bank</option>
          </select>
        </div>
      )}

      {error && <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 8, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: C.red, fontSize: 13 }}>❌ {error}</div>}

      {/* Security badges */}
      <div style={{ display: "flex", gap: 16, justifyContent: "center", marginBottom: 20, flexWrap: "wrap" }}>
        {["🔒 256-bit SSL Encrypted", "🛡️ PCI DSS Compliant", "✅ Secure Gateway"].map(b => (
          <span key={b} style={{ fontSize: 11, color: C.dimmed, display: "flex", alignItems: "center", gap: 4 }}>{b}</span>
        ))}
      </div>

      <button onClick={processPayment} style={{ ...S.btn, width: "100%", padding: 16, fontSize: 16, fontWeight: 800, boxShadow: `0 6px 24px rgba(124,58,237,0.4)` }}>
        Pay ₹{amount}L Securely →
      </button>

      <p style={{ textAlign: "center", fontSize: 11, color: C.dimmed, marginTop: 10 }}>By proceeding, you agree to our Terms of Service and Payment Policy</p>
    </div>
  );
}

/* ─── Auth Forms ───────────────────────────────────────────────────────────── */
function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [step, setStep] = useState("form"); // "form", "verify", "forgot", "reset"
  const [form, setForm] = useState({ email: "", phone: "", password: "", name: "", role: "customer" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tempUser, setTempUser] = useState(null);
  const [otp, setOtp] = useState({ email: "", phone: "", reset: "" });
  const [resetPwd, setResetPwd] = useState("");
  const [resetUserId, setResetUserId] = useState(null);

  const submit = async () => {
    setLoading(true); setError("");
    try {
      const url = mode === "login" ? `${BACKEND}/auth/login-customer` : `${BACKEND}/auth/register`;
      const body = mode === "login" ? { email: form.email, password: form.password } : form;
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Request failed");

      if (mode === "register" && form.role === "customer") {
        setTempUser(data);
        setStep("verify");
      } else {
        localStorage.setItem("ai_token", data.token);
        localStorage.setItem("ai_user", JSON.stringify(data.user));
        onLogin(data.user, data.token);
      }
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const handleForgotPassword = async () => {
    setLoading(true); setError("");
    try {
      const res = await fetch(`${BACKEND}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email })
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
        body: JSON.stringify({ user_id: resetUserId, code: otp.reset, new_password: resetPwd })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Reset failed");
      alert("Password reset successful! Please login.");
      setStep("form");
      setMode("login");
      setOtp({ ...otp, reset: "" });
      setResetPwd("");
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const verify = async (type) => {
    setLoading(true); setError("");
    try {
      const res = await fetch(`${BACKEND}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: tempUser.user.id, otp_type: type, code: otp[type] })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Verification failed");
      
      const updatedUser = { ...tempUser.user, is_email_verified: data.is_email_verified, is_phone_verified: data.is_phone_verified };
      setTempUser({ ...tempUser, user: updatedUser });

      if (updatedUser.is_email_verified && updatedUser.is_phone_verified) {
        localStorage.setItem("ai_token", tempUser.token);
        localStorage.setItem("ai_user", JSON.stringify(updatedUser));
        onLogin(updatedUser, tempUser.token);
      }
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const resend = async (type) => {
    try {
      await fetch(`${BACKEND}/auth/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: tempUser.user.id, otp_type: type })
      });
      alert(`OTP resent to your ${type}!`);
    } catch (e) { setError("Failed to resend OTP"); }
  };

  if (step === "verify") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: GRAD.hero, fontFamily: "Inter,sans-serif", padding: 20 }}>
        <div className="full-mobile p-sm-mobile" style={{ width: "100%", maxWidth: 460, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, borderRadius: 24, padding: 40, backdropFilter: "blur(20px)", boxShadow: "0 20px 80px rgba(0,0,0,0.5)" }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: "rgba(124,58,237,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28, border: "1px solid rgba(124,58,237,0.2)" }}>🛡️</div>
            <h2 style={{ margin: "0 0 8px", fontSize: "1.8rem", fontWeight: 900, color: C.text, letterSpacing: "-0.02em" }}>Secure Verification</h2>
            <p style={{ margin: 0, fontSize: 14, color: C.muted, lineHeight: 1.5 }}>Check your devices for the 6-digit codes.</p>
          </div>

          {/* Email Verify */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <label style={{ ...S.label, marginBottom: 0 }}>Email OTP ({tempUser.user.email})</label>
              {tempUser.user.is_email_verified ? <span style={{ color: C.green, fontSize: 12, fontWeight: 700 }}>✓ VERIFIED</span> : <span onClick={() => resend("email")} style={{ color: "#a78bfa", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>RESEND CODE</span>}
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <input disabled={tempUser.user.is_email_verified} value={otp.email} onChange={e => setOtp({ ...otp, email: e.target.value })} placeholder="000000" style={{ ...S.input, flex: 1, textAlign: "center", fontSize: 18, letterSpacing: "0.2em", fontWeight: 700, borderColor: otp.email.length === 6 ? C.purple : C.border }} maxLength={6} />
              {!tempUser.user.is_email_verified && <button onClick={() => verify("email")} disabled={loading || otp.email.length < 6} style={{ ...S.btn, padding: "0 24px", borderRadius: 12, fontSize: 13 }}>Verify</button>}
            </div>
          </div>

          {/* Phone Verify */}
          <div style={{ marginBottom: 36 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <label style={{ ...S.label, marginBottom: 0 }}>Phone OTP ({tempUser.user.phone})</label>
              {tempUser.user.is_phone_verified ? <span style={{ color: C.green, fontSize: 12, fontWeight: 700 }}>✓ VERIFIED</span> : <span onClick={() => resend("phone")} style={{ color: "#a78bfa", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>RESEND CODE</span>}
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <input disabled={tempUser.user.is_phone_verified} value={otp.phone} onChange={e => setOtp({ ...otp, phone: e.target.value })} placeholder="000000" style={{ ...S.input, flex: 1, textAlign: "center", fontSize: 18, letterSpacing: "0.2em", fontWeight: 700, borderColor: otp.phone.length === 6 ? C.purple : C.border }} maxLength={6} />
              {!tempUser.user.is_phone_verified && <button onClick={() => verify("phone")} disabled={loading || otp.phone.length < 6} style={{ ...S.btn, padding: "0 24px", borderRadius: 12, fontSize: 13 }}>Verify</button>}
            </div>
          </div>

          {error && <div style={{ marginBottom: 24, padding: "14px", borderRadius: 12, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: C.red, fontSize: 13, textAlign: "center", fontWeight: 500 }}>{error}</div>}
          
          <button onClick={() => setStep("form")} style={{ width: "100%", background: "none", border: "none", color: C.dimmed, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>← Back to Registration</button>
        </div>
      </div>
    );
  }

  if (step === "forgot") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: GRAD.hero, fontFamily: "Inter,sans-serif", padding: 20 }}>
        <div className="full-mobile p-sm-mobile" style={{ width: "100%", maxWidth: 460, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, borderRadius: 24, padding: 40, backdropFilter: "blur(20px)", boxShadow: "0 20px 80px rgba(0,0,0,0.5)" }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: "rgba(167,139,250,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28, border: "1px solid rgba(167,139,250,0.2)" }}>🔑</div>
            <h2 style={{ margin: "0 0 8px", fontSize: "1.8rem", fontWeight: 900, color: C.text, letterSpacing: "-0.02em" }}>Recover Password</h2>
            <p style={{ margin: 0, fontSize: 14, color: C.muted, lineHeight: 1.5 }}>Enter your email to receive a secure reset code.</p>
          </div>

          <div style={{ marginBottom: 28 }}>
            <label style={S.label}>Registered Email</label>
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" style={{ ...S.input, padding: "14px 18px" }} />
          </div>

          {error && <div style={{ marginBottom: 24, padding: "14px", borderRadius: 12, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: C.red, fontSize: 13, textAlign: "center", fontWeight: 500 }}>{error}</div>}
          
          <button className="btn-primary" onClick={handleForgotPassword} disabled={loading || !form.email} style={{ ...S.btn, width: "100%", padding: 16, marginBottom: 24, fontSize: 15 }}>
            {loading ? "Sending Code..." : "Send Reset Code →"}
          </button>

          <button onClick={() => setStep("form")} style={{ width: "100%", background: "none", border: "none", color: C.dimmed, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>← Back to Sign In</button>
        </div>
      </div>
    );
  }

  if (step === "reset") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: GRAD.hero, fontFamily: "Inter,sans-serif", padding: 20 }}>
        <div className="full-mobile p-sm-mobile" style={{ width: "100%", maxWidth: 460, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, borderRadius: 24, padding: 40, backdropFilter: "blur(20px)", boxShadow: "0 20px 80px rgba(0,0,0,0.5)" }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: "rgba(16,185,129,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28, border: "1px solid rgba(16,185,129,0.2)" }}>✨</div>
            <h2 style={{ margin: "0 0 8px", fontSize: "1.8rem", fontWeight: 900, color: C.text, letterSpacing: "-0.02em" }}>New Password</h2>
            <p style={{ margin: 0, fontSize: 14, color: C.muted, lineHeight: 1.5 }}>Check your email for the 6-digit code.</p>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={S.label}>Reset Code</label>
            <input value={otp.reset} onChange={e => setOtp({ ...otp, reset: e.target.value })} placeholder="000000" style={{ ...S.input, textAlign: "center", fontSize: 18, letterSpacing: "0.2em", fontWeight: 700, padding: "12px" }} maxLength={6} />
          </div>

          <div style={{ marginBottom: 32 }}>
            <label style={S.label}>New Password</label>
            <input type="password" value={resetPwd} onChange={e => setResetPwd(e.target.value)} placeholder="Minimum 6 characters" style={{ ...S.input, padding: "14px 18px" }} />
          </div>

          {error && <div style={{ marginBottom: 24, padding: "14px", borderRadius: 12, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: C.red, fontSize: 13, textAlign: "center", fontWeight: 500 }}>{error}</div>}
          
          <button className="btn-primary" onClick={handleResetPassword} disabled={loading || otp.reset.length < 6 || resetPwd.length < 6} style={{ ...S.btn, width: "100%", padding: 16, marginBottom: 24, fontSize: 15 }}>
            {loading ? "Updating..." : "Update Password →"}
          </button>

          <button onClick={() => setStep("forgot")} style={{ width: "100%", background: "none", border: "none", color: C.dimmed, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>← Request new code</button>
        </div>
      </div>
    );
  }

  const FEATURES = [
    { icon: "🤖", label: "AI Domain Detection", desc: "22 industry domains identified instantly" },
    { icon: "⚡", label: "Smart Risk Analysis", desc: "Budget, timeline & tech risk scoring" },
    { icon: "💬", label: "AI Negotiation Engine", desc: "NegotiAI optimises your package" },
    { icon: "🗺️", label: "Sprint Roadmaps", desc: "Auto-generated Gantt & sprint plans" },
    { icon: "💳", label: "Secure Checkout", desc: "PCI-DSS compliant payment gateway" },
    { icon: "📊", label: "Live Sprint Tracking", desc: "Real-time engineer progress updates" },
  ];

  return (
    <div style={{ minHeight: "100vh", display: "flex", fontFamily: "Inter,sans-serif", background: GRAD.hero }} className="flex-col-mobile">
      {/* ── Left hero panel ─────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "60px 56px", position: "relative", overflow: "hidden" }} className="fade-up p-sm-mobile">
        {/* bg orbs */}
        <div style={{ position: "absolute", top: 80, left: -60, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle,rgba(124,58,237,0.18),transparent 70%)", filter: "blur(30px)", animation: "orb 8s ease-in-out infinite", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: 100, right: 40, width: 240, height: 240, borderRadius: "50%", background: "radial-gradient(circle,rgba(37,99,235,0.15),transparent 70%)", filter: "blur(24px)", animation: "orb 11s ease-in-out infinite reverse", pointerEvents: "none" }} />

        <div style={{ position: "relative", zIndex: 1 }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 48 }}>
            <div style={{ width: 46, height: 46, borderRadius: 14, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, boxShadow: "0 4px 24px rgba(124,58,237,0.5)" }}>⚡</div>
            <span style={{ fontWeight: 900, fontSize: "1.2rem", background: GRAD.accent, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>AI Project Platform</span>
          </div>

          <h1 style={{ margin: "0 0 16px", fontSize: "clamp(2.2rem, 5vw, 3.4rem)", fontWeight: 900, lineHeight: 1.1, letterSpacing: "-0.04em", background: GRAD.accent, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Ship Smarter.<br />Build Faster.
          </h1>
          <p style={{ margin: "0 0 40px", fontSize: 17, color: C.muted, lineHeight: 1.7, maxWidth: 460 }}>
            Describe your idea. Our AI analyses the domain, estimates risk, negotiates the best package, and generates a full sprint roadmap — in seconds.
          </p>

          {/* Feature grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, maxWidth: 520 }}>
            {FEATURES.map((f, i) => (
              <div key={i} className="card-hover" style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: "16px", background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, borderRadius: 16, backdropFilter: "blur(12px)" }}>
                <span style={{ fontSize: 24, lineHeight: 1 }}>{f.icon}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13, color: C.text, marginBottom: 4 }}>{f.label}</div>
                  <div style={{ fontSize: 11, color: C.dimmed, lineHeight: 1.4 }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Trust row */}
          <div style={{ display: "flex", gap: 36, marginTop: 48, flexWrap: "wrap" }}>
            {[["22+", "Domains"], ["100%", "AI-Driven"], ["₹", "INR Pricing"]].map(([val, lbl]) => (
              <div key={lbl}>
                <div style={{ fontSize: "1.8rem", fontWeight: 900, background: GRAD.accent, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{val}</div>
                <div style={{ fontSize: 12, color: C.dimmed, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>{lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right auth panel ─────────────────────────────────────────────── */}
      <div style={{ width: 500, display: "flex", flexDirection: "column", justifyContent: "center", padding: "48px", borderLeft: `1px solid ${C.border}`, background: "rgba(255,255,255,0.015)", backdropFilter: "blur(40px)" }} className="full-mobile p-sm-mobile">
        <div style={{ marginBottom: 40, textAlign: "center" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: "2rem", fontWeight: 900, color: C.text, letterSpacing: "-0.02em" }}>{mode === "login" ? "Welcome Back" : "Join the Future"}</h2>
          <p style={{ margin: 0, fontSize: 15, color: C.muted, fontWeight: 500 }}>{mode === "login" ? "Sign in to your account" : "Create your account in seconds"}</p>
        </div>

        {/* Tab toggle */}
        <div style={{ display: "flex", borderRadius: 16, overflow: "hidden", border: `1px solid ${C.borderBright}`, marginBottom: 32, background: "rgba(255,255,255,0.02)", padding: 4 }}>
          {["login", "register"].map(m => (
            <button key={m} onClick={() => { setMode(m); setError(""); }} style={{ flex: 1, padding: "12px", border: "none", borderRadius: 12, background: mode === m ? GRAD.primary : "transparent", color: mode === m ? "#fff" : C.muted, fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "Inter,sans-serif", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)" }}>
              {m === "login" ? "Sign In" : "Register"}
            </button>
          ))}
        </div>

        <div className="fade-in">
          {mode === "register" && (
            <div style={{ marginBottom: 20 }}>
              <label style={S.label}>Full Name</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. John Doe" style={{ ...S.input, padding: "14px 18px" }} />
            </div>
          )}
          <div style={{ marginBottom: 20 }}>
            <label style={S.label}>Email Address</label>
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" style={{ ...S.input, padding: "14px 18px" }} />
          </div>
          {mode === "register" && (
            <div style={{ marginBottom: 20 }}>
              <label style={S.label}>Phone Number</label>
              <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+91 00000 00000" style={{ ...S.input, padding: "14px 18px" }} />
            </div>
          )}
          <div style={{ marginBottom: 20 }}>
            <label style={S.label}>Password</label>
            <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} onKeyDown={e => e.key === "Enter" && submit()} placeholder={mode === "register" ? "At least 6 characters" : "••••••••"} style={{ ...S.input, padding: "14px 18px" }} />
          </div>

          {mode === "register" && (
            <div style={{ marginBottom: 24 }}>
              <label style={S.label}>Account Type</label>
              <div style={{ display: "flex", gap: 12 }}>
                {[["customer", "👤 Customer"], ["engineer", "⚙️ Engineer"]].map(([val, label]) => (
                  <button key={val} onClick={() => setForm({ ...form, role: val })} style={{ flex: 1, padding: "14px 8px", border: `2px solid ${form.role === val ? C.purple : C.border}`, borderRadius: 14, background: form.role === val ? "rgba(124,58,237,0.12)" : "transparent", color: form.role === val ? "#c4b5fd" : C.muted, fontWeight: 800, fontSize: 13, cursor: "pointer", transition: "all 0.2s" }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "login" && (
            <div style={{ textAlign: "right", marginTop: -12, marginBottom: 24 }}>
              <span onClick={() => { setStep("forgot"); setError(""); }} style={{ fontSize: 13, color: "#a78bfa", cursor: "pointer", fontWeight: 700 }}>Forgot Password?</span>
            </div>
          )}

          {error && <div style={{ marginBottom: 24, padding: "14px", borderRadius: 14, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: C.red, fontSize: 13, display: "flex", alignItems: "center", gap: 10, fontWeight: 500 }}><span>⚠️</span> {error}</div>}

          <button className="btn-primary" onClick={submit} disabled={loading} style={{ ...S.btn, width: "100%", padding: "16px", fontSize: 16, letterSpacing: "0.02em" }}>
            {loading ? <><Spinner /> {mode === "login" ? "Authenticating..." : "Creating Account..."}</> : mode === "login" ? "Sign In →" : "Create Account →"}
          </button>
        </div>

        {mode === "login" && <p style={{ margin: "28px 0 0", textAlign: "center", fontSize: 14, color: C.dimmed, fontWeight: 500 }}>Don't have an account? <span onClick={() => setMode("register")} style={{ color: "#a78bfa", cursor: "pointer", fontWeight: 700 }}>Sign up free</span></p>}

        <div style={{ display: "flex", gap: 20, justifyContent: "center", marginTop: 40, opacity: 0.5 }}>
          {["🔒 SSL", "🛡️ SOC2", "✅ Secure"].map(b => (
            <span key={b} style={{ fontSize: 11, color: C.dimmed, display: "flex", alignItems: "center", gap: 4, fontWeight: 700 }}>{b}</span>
          ))}
        </div>
        
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: `1px solid ${C.border}`, textAlign: "center" }}>
          <p style={{ color: C.dimmed, fontSize: 12, margin: 0, fontWeight: 600 }}>
            Access Portals: <br/>
            <a href="http://localhost:3001" style={{ color: "#a78bfa", textDecoration: "none" }} target="_blank" rel="noreferrer">Engineers</a> • 
            <a href="http://localhost:3002" style={{ color: "#f59e0b", textDecoration: "none", marginLeft: 8 }} target="_blank" rel="noreferrer">Admins</a> •
            <a href="http://localhost:3003" style={{ color: "#10b981", textDecoration: "none", marginLeft: 8 }} target="_blank" rel="noreferrer">Staff Central</a>
          </p>
        </div>

      </div>
    </div>
  );
}

/* ─── Notification Bell ─────────────────────────────────────────────────────── */
function NotificationBell({ token, setTab }) {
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

  const markRead = async (id, link) => {
    try {
      await fetch(`${BACKEND}/notifications/${id}/read`, { method: "PUT", headers: authHeader });
      load();
      if (link) { setTab(link); setOpen(false); }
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
                  onClick={() => markRead(n.id, n.link)}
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

/* ─── Settings Modal ────────────────────────────────────────────────────────── */
function SettingsModal({ user, onClose, token }) {
  const [activeTab, setActiveTab] = useState("profile");
  const [formData, setForm] = useState({ name: user.name, email: user.email, phone: user.phone_number || "" });
  const [prefs, setPrefs] = useState({ notifications: true, autoSave: true, compactMode: false });
  const [loading, setLoading] = useState(false);

  const save = async () => {
    setLoading(true);
    // Mock save
    await new Promise(r => setTimeout(r, 1000));
    setLoading(false);
    onClose();
  };

  const TABS = [
    { id: "profile", label: "👤 Profile", icon: "👤" },
    { id: "preferences", label: "⚙️ Preferences", icon: "⚙️" },
    { id: "security", label: "🛡️ Security", icon: "🛡️" },
  ];

  return (
    <div className="fade-in" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="scale-in" style={{ ...S.cardElevated, width: "100%", maxWidth: 700, padding: 0, overflow: "hidden", display: "flex", height: 500 }}>
        {/* Sidebar */}
        <div style={{ width: 200, background: "rgba(255,255,255,0.02)", borderRight: `1px solid ${C.border}`, padding: "24px 12px" }}>
          <div style={{ padding: "0 12px 24px" }}>
            <div style={{ fontWeight: 900, fontSize: "1.1rem", background: GRAD.accent, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Settings</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
                padding: "12px 16px", borderRadius: 12, border: "none", textAlign: "left", fontSize: 14, fontWeight: 600,
                background: activeTab === t.id ? "rgba(124,58,237,0.1)" : "transparent",
                color: activeTab === t.id ? C.purpleLight : C.muted,
                cursor: "pointer", transition: "0.2s"
              }}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, padding: 32, overflowY: "auto" }}>
            {activeTab === "profile" && (
              <div className="fade-in">
                <h3 style={{ margin: "0 0 24px", fontWeight: 800 }}>Account Profile</h3>
                <div style={{ display: "flex", gap: 20, alignItems: "center", marginBottom: 32 }}>
                  <div style={{ width: 64, height: 64, borderRadius: "50%", background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 900 }}>{user.name?.[0]}</div>
                  <div>
                    <button style={{ ...S.btnSec, padding: "6px 14px", fontSize: 12 }}>Change Avatar</button>
                    <p style={{ margin: "8px 0 0", fontSize: 11, color: C.dimmed }}>JPG, PNG or GIF. Max size 2MB.</p>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  <div><label style={S.label}>Full Name</label><input value={formData.name} onChange={e => setForm({...formData, name: e.target.value})} style={S.input} /></div>
                  <div><label style={S.label}>Email Address</label><input value={formData.email} disabled style={{ ...S.input, opacity: 0.6 }} /></div>
                  <div><label style={S.label}>Phone Number</label><input value={formData.phone} onChange={e => setForm({...formData, phone: e.target.value})} style={S.input} /></div>
                </div>
              </div>
            )}

            {activeTab === "preferences" && (
              <div className="fade-in">
                <h3 style={{ margin: "0 0 24px", fontWeight: 800 }}>App Preferences</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  {[
                    { id: "notifications", label: "Email Notifications", desc: "Receive updates about your project sprints." },
                    { id: "autoSave", label: "Auto-save Drafts", desc: "Automatically save project analysis drafts." },
                    { id: "compactMode", label: "Compact UI Mode", desc: "Reduce spacing and font sizes for data density." },
                  ].map(p => (
                    <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ maxWidth: "80%" }}>
                        <div style={{ fontWeight: 700, fontSize: 14, color: C.text }}>{p.label}</div>
                        <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{p.desc}</div>
                      </div>
                      <div onClick={() => setPrefs({...prefs, [p.id]: !prefs[p.id]})} style={{ 
                        width: 44, height: 24, borderRadius: 22, background: prefs[p.id] ? C.purple : "rgba(255,255,255,0.1)", 
                        position: "relative", cursor: "pointer", transition: "0.3s" 
                      }}>
                        <div style={{ 
                          width: 18, height: 18, borderRadius: "50%", background: "#fff", position: "absolute", 
                          top: 3, left: prefs[p.id] ? 23 : 3, transition: "0.3s", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" 
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "security" && (
              <div className="fade-in">
                <h3 style={{ margin: "0 0 24px", fontWeight: 800 }}>Security Settings</h3>
                <div style={{ padding: 20, background: "rgba(245,158,11,0.05)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: 12, marginBottom: 24 }}>
                  <div style={{ display: "flex", gap: 12 }}>
                    <span style={{ fontSize: 20 }}>🔑</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: C.yellow }}>Two-Factor Authentication</div>
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>2FA is currently enabled for your account (Email + SMS).</div>
                    </div>
                  </div>
                </div>
                <button style={{ ...S.btnSec, width: "100%", padding: 14, color: C.text }}>Change Password</button>
                <button style={{ ...S.btnSec, width: "100%", padding: 14, marginTop: 12, color: C.red, borderColor: "rgba(239,68,68,0.2)" }}>Deactivate Account</button>
              </div>
            )}
          </div>

          <div style={{ padding: "20px 32px", borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "flex-end", gap: 12 }}>
            <button onClick={onClose} style={S.btnSec}>Cancel</button>
            <button onClick={save} disabled={loading} style={S.btn}>
              {loading ? <Spinner /> : "Save Changes"}
            </button>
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

  const items = [
    { label: "View Profile", icon: "👤", onClick: onSettings },
    { label: "Account Settings", icon: "⚙️", onClick: onSettings },
    { label: "App Preferences", icon: "🎨", onClick: onSettings },
    { label: "Help & Support", icon: "❓", onClick: () => alert("Contacting support...") },
  ];

  return (
    <div ref={dropdownRef} className="fade-in" style={{
      position: "absolute", top: 54, right: 0, width: 280,
      background: "rgba(10,10,35,0.98)", backdropFilter: "blur(30px)",
      border: `1px solid ${C.borderBright}`, borderRadius: 24,
      boxShadow: "0 30px 70px rgba(0,0,0,0.7), 0 0 20px rgba(124,58,237,0.1)", zIndex: 300,
      overflow: "hidden", animation: "dropIn 0.3s cubic-bezier(0.2, 1, 0.2, 1)"
    }}>
      <div style={{ padding: "24px 24px 20px", borderBottom: `1px solid ${C.border}`, background: "linear-gradient(180deg, rgba(124,58,237,0.05) 0%, transparent 100%)" }}>
        <div style={{ fontWeight: 800, fontSize: 17, color: "#fff", letterSpacing: "-0.01em" }}>{user.name}</div>
        <div style={{ fontSize: 13, color: C.dimmed, marginTop: 4 }}>{user.email}</div>
        <div style={{ marginTop: 14, display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 10, background: "rgba(124,58,237,0.15)", color: C.purpleLight, fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", border: `1px solid ${C.purple}33` }}>
          <span style={{ fontSize: 14 }}>✨</span> Premium Account
        </div>
      </div>
      
      <div style={{ padding: 8 }}>
        {items.map((item, i) => (
          <button key={i} onClick={() => { item.onClick(); onClose(); }} style={{
            width: "100%", padding: "12px 14px", display: "flex", alignItems: "center", gap: 12,
            background: "transparent", border: "none", borderRadius: 12, cursor: "pointer",
            transition: "0.2s", textAlign: "left"
          }} className="btn-hover-subtle">
            <span style={{ fontSize: 16 }}>{item.icon}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{item.label}</span>
          </button>
        ))}
      </div>

      <div style={{ padding: 8, borderTop: `1px solid ${C.border}`, background: "rgba(255,255,255,0.02)" }}>
        <button onClick={logout} style={{
          width: "100%", padding: "12px 14px", display: "flex", alignItems: "center", gap: 12,
          background: "transparent", border: "none", borderRadius: 12, cursor: "pointer",
          color: C.red, transition: "0.2s", textAlign: "left"
        }} className="btn-hover-subtle">
          <span style={{ fontSize: 16 }}>🚪</span>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Sign Out</span>
        </button>
      </div>

      <style>{`
        .btn-hover-subtle:hover { background: rgba(255,255,255,0.06) !important; }
      `}</style>
    </div>
  );
}

/* ─── Main App ─────────────────────────────────────────────────────────────── */
function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("ai_user")); } catch { return null; } });
  const [token, setToken] = useState(() => localStorage.getItem("ai_token") || "");
  const [tab, setTab] = useState("analyze");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Project state
  const [desc, setDesc] = useState("");
  const [features, setFeatures] = useState([]);
  const [timeline, setTimeline] = useState(12);
  const [budget, setBudget] = useState(5);
  const [result, setResult] = useState(null);
  const [negotiation, setNeg] = useState(null);
  const [chosenPkg, setChosen] = useState(null);
  const [loading, setLoading] = useState(false);
  const [negLoading, setNegLoad] = useState(false);
  const [error, setError] = useState("");
  const [projectId, setProjectId] = useState(() => {
    const v = localStorage.getItem("current_project_id");
    return v ? Number(v) : null;
  });
  const [sprintsInited, setSprintsInited] = useState(() => {
    return localStorage.getItem("sprints_inited") === "true";
  });
  const [customFeatures, setCustomFeatures] = useState([]);
  const [customPkg, setCustomPkg] = useState(null);
  const [customLoading, setCustomLoading] = useState(false);
  const [paymentPending, setPaymentPending] = useState(null); // { projectId, amount, domain, pkgName, features, timelineWeeks }
  const [contacting, setContacting] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [showContactDialog, setShowContactDialog] = useState(null); // { pkgName: string | null }
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const authHeader = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

  const contactStaff = useCallback(async (packageName = null) => {
    setContacting(true); setError("");
    try {
      let pid = projectId;
      if (!pid && result) {
        const createRes = await fetch(`${BACKEND}/projects/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeader },
          body: JSON.stringify({
            project_title: `${result.domain.domain} (Draft)`,
            project_description: desc,
            domain: result.domain.domain,
            estimated_budget: budget,
            estimated_duration_weeks: timeline,
          }),
        });
        const created = await createRes.json();
        if (createRes.ok) {
          pid = created.project_id;
          setProjectId(pid);
          localStorage.setItem("current_project_id", String(pid));
        }
      }

      if (!pid) throw new Error("Please run project analysis first.");

      const res = await fetch(`${BACKEND}/projects/contact-staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ project_id: pid, package_name: packageName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to notify staff");
      
      setContactSuccess(true);
      setShowContactDialog(null);
      setTimeout(() => setContactSuccess(false), 6000);
    } catch (e) { 
      setError(e.message);
      setShowContactDialog(null);
    }
    finally { setContacting(false); }
  }, [result, projectId, desc, budget, timeline, token]);

  const logout = () => {
    localStorage.removeItem("ai_token");
    localStorage.removeItem("ai_user");
    setUser(null); setToken(""); setResult(null); setNeg(null); setChosen(null);
  };

  const onLogin = (u, t) => { setUser(u); setToken(t); };

  /* ── Analyze ────────────────────────────────────────────────────────────── */
  const analyze = useCallback(async () => {
    setLoading(true); setError(""); setResult(null); setNeg(null); setChosen(null); setSprintsInited(false);
    try {
      const payload = { description: desc, features, timeline, budget };
      const res = await fetch(`${BACKEND}/projects/analyze`, { method: "POST", headers: { "Content-Type": "application/json", ...authHeader }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok || data.status === "error") throw new Error(data.message || "Backend error");
      setResult(data);
    } catch (e) { setError(e.message || "Backend unreachable"); }
    finally { setLoading(false); }
  }, [desc, features, timeline, budget, token]);

  /* ── Negotiate ──────────────────────────────────────────────────────────── */
  const negotiate = useCallback(async () => {
    if (!result) {
      setError("Please run project analysis first.");
      return;
    }
    setNegLoad(true); setNeg(null); setChosen(null); setError("");
    try {
      console.log("Negotiating with payload:", { description: desc, domain: result.domain.domain, features, timeline, budget });
      const res = await fetch(`${BACKEND}/projects/negotiate`, {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ description: desc, domain: result.domain.domain, features, timeline, budget }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Negotiation request failed");
      
      setNeg(data);
      console.log("Negotiation successful, switching to negotiate tab");
      setTab("negotiate");
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 100);
    } catch (e) { 
      console.error("Negotiation error:", e);
      setError("Negotiation failed: " + e.message); 
      // Force switch tab anyway if data exists but scroll failed
      if (e.message.includes("scroll")) setTab("negotiate");
    }
    finally { setNegLoad(false); }
  }, [result, desc, features, timeline, budget, token, setTab]);

  /* ── Auth guard (AFTER all hooks) ──────────────────────────────────────── */
  if (!user) return <AuthPage onLogin={onLogin} />;

  /* ── Tabs ───────────────────────────────────────────────────────────────── */
  const TABS = [
    { id: "projects", label: "Projects", icon: "🗂" },
    { id: "analyze", label: "Analyze", icon: "🔬" },
    { id: "negotiate", label: "Negotiate", icon: "💬" },
    { id: "sprints", label: "My Sprints", icon: "📋" },
    { id: "support", label: "Help & Support", icon: "❓" },
  ];

  return (
    <div style={S.root}>
      <style>{GLOBAL_CSS}</style>

      {/* ── MOBILE HEADER ──────────────────────────────────────────────── */}
      <div className="mobile-header">
        <button 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          style={{ background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, color: C.text, width: 44, height: 44, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, cursor: "pointer" }}
        >
          {isMenuOpen ? "✕" : "☰"}
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 10, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, boxShadow: "0 4px 16px rgba(124,58,237,0.4)" }}>⚡</div>
          <span style={{ fontWeight: 900, fontSize: "1rem", color: "#fff" }}>AI Platform</span>
        </div>
        <div style={{ width: 44 }} /> {/* Spacer */}
      </div>

      <div className="layout-wrapper">
        {/* ── SIDEBAR (DESKTOP) ────────────────────────────────────────── */}
        <aside className={`sidebar ${isMenuOpen ? "open" : ""}`}>
          <div style={{ padding: "32px 24px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 42, height: 42, borderRadius: 14, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, boxShadow: "0 8px 24px rgba(124,58,237,0.5)", flexShrink: 0 }}>⚡</div>
            <div className="logo-text">
              <div style={{ fontWeight: 900, fontSize: "1.1rem", background: GRAD.accent, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", lineHeight: 1.1 }}>AI Platform</div>
              <div style={{ fontSize: 9, color: C.dimmed, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase" }}>Enterprise</div>
            </div>
          </div>

          <nav style={{ flex: 1, paddingTop: 12 }}>
            <p className="nav-label" style={{ padding: "0 28px 12px", fontSize: 11, color: C.dimmed, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em" }}>Main Menu</p>
            {TABS.map(t => (
              <div 
                key={t.id} 
                className={`nav-item ${tab === t.id ? "active" : ""}`}
                onClick={() => { setTab(t.id); setIsMenuOpen(false); }}
              >
                <span style={{ fontSize: 18, width: 24, textAlign: "center" }}>{t.icon}</span>
                <span className="nav-label">{t.label}</span>
              </div>
            ))}
          </nav>
        </aside>

        {/* ── MAIN CONTENT ─────────────────────────────────────────────── */}
        <main className="main-content" style={{ paddingTop: 0 }}>
          <header className="header-desktop hide-mobile">
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <NotificationBell token={token} setTab={setTab} />
              
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 16px", borderRadius: 16, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, cursor: "pointer", position: "relative" }} onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
                <div style={{ width: 36, height: 36, borderRadius: 12, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 14, flexShrink: 0, border: `2px solid ${isDropdownOpen ? C.purpleLight : "transparent"}`, transition: "0.2s" }}>{user.name?.[0]?.toUpperCase()}</div>
                <div className="nav-label" style={{ overflow: "hidden" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
                  <div style={{ fontSize: 10, color: C.dimmed, fontWeight: 600 }}>PRO CUSTOMER</div>
                </div>
                {isDropdownOpen && <UserDropdown user={user} logout={logout} onSettings={() => setIsSettingsOpen(true)} onClose={() => setIsDropdownOpen(false)} />}
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={logout} className="btn-hover-subtle" style={{ width: 40, height: 40, background: "rgba(239,68,68,0.05)", border: `1px solid ${C.red}33`, borderRadius: 10, cursor: "pointer", color: C.red, fontSize: 16 }} title="Logout">🚪</button>
              </div>
            </div>
          </header>

          <div style={{ padding: "40px" }}>
            {/* STAFF NOTIFICATION SUCCESS (Global Overlay) */}
          {contactSuccess && (
              <div className="fade-up" style={{
                  position: "fixed", bottom: 30, right: 30, zIndex: 1000,
                  padding: "16px 24px", background: "rgba(16,185,129,0.95)", backdropFilter: "blur(10px)",
                  borderRadius: 16, border: `1px solid ${C.green}44`, boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
                  display: "flex", alignItems: "center", gap: 14, color: "#fff"
              }}>
                  <span style={{ fontSize: 24 }}>✅</span>
                  <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>Staff Notified!</div>
                      <div style={{ fontSize: 12, opacity: 0.9 }}>Our team will contact you shortly to finalize details.</div>
                  </div>
              </div>
          )}

          {/* CONTACT DIALOG MODAL (Global Overlay) */}
          {showContactDialog && (
              <div className="fade-in" style={{
                  position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.8)",
                  backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20
              }}>
                  <div className="scale-in" style={{
                      ...S.cardElevated, width: "100%", maxWidth: 460, textAlign: "center", padding: "40px 32px"
                  }}>
                      <div style={{ width: 72, height: 72, borderRadius: 24, background: GRAD.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 24px", boxShadow: "0 12px 32px rgba(167,139,250,0.3)" }}>🤝</div>
                      <h2 style={{ margin: "0 0 12px", fontSize: "1.6rem", fontWeight: 900 }}>Contact Project Expert?</h2>
                      <p style={{ margin: "0 0 32px", color: C.muted, fontSize: 15, lineHeight: 1.6 }}>
                          {showContactDialog.pkgName 
                            ? `Would you like our staff to contact you regarding the "${showContactDialog.pkgName}" package? We'll share your project requirements and customer details with them.`
                            : `Would you like to speak with a human project manager about your requirements? We'll notify our team to review your analysis and get in touch.`}
                      </p>
                      
                      <div style={{ display: "flex", gap: 12 }}>
                          <button onClick={() => setShowContactDialog(null)} style={{ ...S.btnSec, flex: 1, padding: 14 }}>Cancel</button>
                          <button onClick={() => contactStaff(showContactDialog.pkgName)} disabled={contacting} style={{ ...S.btn, flex: 1, padding: 14, background: GRAD.accent }}>
                              {contacting ? <Spinner /> : "Yes, Proceed"}
                          </button>
                      </div>
                  </div>
              </div>
          )}

          {/* SETTINGS MODAL */}
          {isSettingsOpen && <SettingsModal user={user} token={token} onClose={() => setIsSettingsOpen(false)} />}

          {/* Top Panel (Contextual) */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 40 }} className="flex-col-mobile gap-sm-mobile">
            <div>
              <h1 style={{ margin: 0, fontSize: "2.2rem", fontWeight: 900, letterSpacing: "-0.03em", background: GRAD.accent, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {TABS.find(t => t.id === tab)?.label}
              </h1>
              <p style={{ margin: "4px 0 0", color: C.muted, fontSize: 15, fontWeight: 500 }}>
                {tab === "analyze" && "Turn your ideas into technical blueprints."}
                {tab === "negotiate" && "Optimize project cost and delivery timeline."}
                {tab === "sprints" && "Track your active development progress."}
                {tab === "projects" && "Manage your past and ongoing ventures."}
                {tab === "support" && "Get expert help for your project."}
              </p>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ background: "rgba(255,255,255,0.03)", padding: "10px 20px", borderRadius: 16, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: C.purpleLight, textTransform: "uppercase", letterSpacing: "0.05em" }}>Status</span>
                <span style={{ width: 8, height: 8, background: C.green, borderRadius: "50%", boxShadow: `0 0 10px ${C.green}` }}></span>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>System Online</span>
              </div>
            </div>
          </div>

        {/* ── ANALYZE TAB ─────────────────────────────────────────────────── */}
        {tab === "analyze" && (
          <div className="grid-1-mobile" style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 32, alignItems: "start" }}>
            {/* Left Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
              <Card title="📋 Project Details" className="fade-up">
                <label style={S.label}>Project Description</label>
                <textarea rows={5} value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe your project idea in detail..." style={{ ...S.textarea, fontSize: 15, lineHeight: 1.6 }} />
                <div style={{ display: "flex", gap: 20, flexWrap: "wrap", marginTop: 24 }}>
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <label style={S.label}>Target Budget (Lakhs)</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <input type="range" min="1" max="50" value={budget} onChange={e => setBudget(Number(e.target.value))} />
                      <span style={{ fontWeight: 800, color: C.green, minWidth: 50, fontSize: 16 }}>₹{budget}L</span>
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <label style={S.label}>Timeline (Weeks)</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <input type="range" min="2" max="24" value={timeline} onChange={e => setTimeline(Number(e.target.value))} />
                      <span style={{ fontWeight: 800, color: C.blue, minWidth: 50, fontSize: 16 }}>{timeline}w</span>
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: 24 }}>
                  <label style={S.label}>Core Features</label>
                  <TagInput tags={features} onChange={setFeatures} />
                </div>
                <button className="btn-primary" onClick={analyze} disabled={loading || !desc} style={{ ...S.btn, width: "100%", marginTop: 24, padding: 16, fontSize: 16 }}>
                  {loading ? <><Spinner />Analyzing Domain & Architecture...</> : "🚀 Analyze Project"}
                </button>
              </Card>

              {result && (
                <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: 32 }}>
                  <Card title="🎯 Domain Detection">
                    <p style={{ color: C.muted, fontSize: 14, marginBottom: 20 }}>AI has identified the primary domain for your project with high confidence.</p>
                    
                    {/* Primary Detected Domain (Large Display) */}
                    <div className="glass" style={{ padding: "24px 32px", borderRadius: 28, background: "rgba(124,58,237,0.12)", border: `1px solid ${C.purple}33`, marginBottom: 24, display: "flex", alignItems: "center", gap: 24 }}>
                      <div style={{ width: 64, height: 64, borderRadius: 20, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, boxShadow: "0 10px 30px rgba(124,58,237,0.3)" }}>
                        {DOMAIN_ICONS[result.domain?.domain] || "🚀"}
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: C.purple, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Primary Domain</div>
                        <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "#fff", letterSpacing: "-0.02em" }}>{result.domain?.domain || "Enterprise System"}</div>
                      </div>
                    </div>

                    {result.domain?.candidates && result.domain.candidates.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <div style={{ fontSize: 12, color: C.dimmed, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>Confidence Matrix (Click to Switch Domain)</div>
                        {result.domain.candidates.map((d, i) => (
                          <div 
                            key={i} 
                            className="domain-chip" 
                            onClick={() => {
                              if (d.domain === result.domain.domain) return;
                              setResult({
                                ...result,
                                domain: {
                                  ...result.domain,
                                  domain: d.domain
                                }
                              });
                            }}
                            style={{ 
                              padding: "16px 20px", 
                              background: d.domain === result.domain.domain ? "rgba(124,58,237,0.15)" : "rgba(255,255,255,0.03)", 
                              borderRadius: 16, 
                              border: `1px solid ${d.domain === result.domain.domain ? C.purple : C.border}`,
                              cursor: "pointer"
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <span style={{ fontSize: 20 }}>{DOMAIN_ICONS[d.domain] || "🔹"}</span>
                                <span style={{ fontWeight: 800, fontSize: 15, color: d.domain === result.domain.domain ? "#fff" : C.text }}>{d.domain}</span>
                              </span>
                              <span style={{ color: d.domain === result.domain.domain ? C.purpleLight : C.muted, fontWeight: 800, fontSize: 14 }}>{(d.confidence * 100).toFixed(0)}% Match</span>
                            </div>
                            <div style={S.confBar}><div style={S.confFill(d.confidence, d.domain === result.domain.domain ? GRAD.primary : i === 1 ? `linear-gradient(90deg,${C.blue},#60a5fa)` : GRAD.success)} /></div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card title="⚠️ Risk Assessment">
                    <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "start" }}>
                      <div style={{ textAlign: "center", padding: "20px 24px", background: "rgba(255,255,255,0.03)", borderRadius: 20, border: `1px solid ${C.border}` }}>
                        <span style={{ ...S.badge(result.risk.risk_level), fontSize: 12, padding: "6px 12px" }}>{result.risk.risk_level} RISK</span>
                        <p style={{ margin: "16px 0 4px", color: C.muted, fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Risk Score</p>
                        <strong style={{ fontSize: "2.4rem", fontWeight: 900, color: result.risk.risk_level === "HIGH" ? C.red : result.risk.risk_level === "MEDIUM" ? C.yellow : C.green }}>{result.risk.risk_score}</strong>
                      </div>
                      <div style={{ flex: 1, minWidth: 240 }}>
                        <p style={{ margin: "0 0 16px", fontSize: 15, lineHeight: 1.6, color: C.text }}>{result.risk.summary}</p>
                        <p style={{ margin: "0 0 10px", fontSize: 12, color: C.muted, fontWeight: 800, letterSpacing: "0.05em" }}>AI STRATEGY</p>
                        <ul style={{ margin: 0, paddingLeft: 20, color: "#c4b5fd", fontSize: 14, lineHeight: 1.6 }}>
                          {(Array.isArray(result.risk.ai_recommendation) ? result.risk.ai_recommendation : [result.risk.ai_recommendation]).map((r, i) => <li key={i} style={{ marginBottom: 8 }}>{r}</li>)}
                        </ul>
                      </div>
                    </div>
                    <div style={{ marginTop: 32, display: "flex", gap: 16 }}>
                      <button className="btn-primary" onClick={negotiate} disabled={negLoading} style={{ ...S.btn, flex: 1, padding: 16 }}>
                        {negLoading ? <><Spinner />Generating Packages...</> : "💬 Get Negotiation Packages"}
                      </button>
                      <button className="btn-sec" onClick={() => setTab("negotiate")} style={{ ...S.btnSec, padding: 16 }}>Skip to Negotiate →</button>
                    </div>
                  </Card>
                </div>
              )}
            </div>

            {/* Right Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
              {!result ? (
                <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", border: `2px dashed ${C.border}`, borderRadius: 28, background: "rgba(255,255,255,0.01)", padding: 40, textAlign: "center" }}>
                  <div>
                    <div style={{ fontSize: 48, marginBottom: 20, opacity: 0.5 }}>⚡</div>
                    <h3 style={{ color: C.muted, fontWeight: 700 }}>Analysis Pending</h3>
                    <p style={{ color: C.dimmed, fontSize: 14, maxWidth: 280, margin: "10px auto 0" }}>Enter project details and click analyze to generate system blueprints and roadmap.</p>
                  </div>
                </div>
              ) : (
                <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: 32 }}>
                  <Card title="🏗️ System Blueprint">
                    <ImageViewer src={`${AI_SERVICE}${result.blueprint_image}`} title="Enterprise Architecture" alt="Blueprint" />
                  </Card>

                  <GeneralRoadmapOutline domain={result.domain.domain} features={features} token={token} />

                  <Card title="🗂️ Execution Plan">
                    <div style={{ textAlign: "center", padding: "32px 20px" }}>
                      <div style={{ fontSize: 32, marginBottom: 16 }}>📅</div>
                      <p style={{ color: C.text, fontSize: 15, fontWeight: 600 }}>Detailed Sprints are one step away.</p>
                      <p style={{ color: C.muted, fontSize: 13, margin: "8px 0 24px" }}>Generate negotiation packages to see the full technical breakdown.</p>
                      <button onClick={negotiate} disabled={negLoading} style={{ ...S.btnSec, padding: "12px 24px" }}>
                        {negLoading ? <Spinner /> : "View Packages"}
                      </button>
                    </div>
                    {sprintsInited && <div style={{ marginTop: 12, padding: "14px", borderRadius: 16, background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", fontSize: 13, color: C.green, textAlign: "center", fontWeight: 600 }}>✅ Sprints initialized successfully!</div>}
                  </Card>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── NEGOTIATE TAB ───────────────────────────────────────────────── */}
        {tab === "negotiate" && (
          <>
            {/* Payment Checkout Overlay */}
            {paymentPending && (
              <Card>
                <PaymentCheckout
                  projectId={paymentPending.projectId}
                  amount={paymentPending.amount}
                  domain={paymentPending.domain}
                  pkgName={paymentPending.pkgName}
                  features={paymentPending.features}
                  timelineWeeks={paymentPending.timelineWeeks}
                  token={token}
                  onSuccess={() => {
                    setChosen(paymentPending.pkgName);
                    setSprintsInited(true);
                    localStorage.setItem("sprints_inited", "true");
                    setPaymentPending(null);
                  }}
                  onCancel={() => setPaymentPending(null)}
                />
              </Card>
            )}
            {!paymentPending && !result && <Card><p style={{ color: C.muted, textAlign: "center", padding: 20 }}>First analyze a project in the <span onClick={() => setTab("analyze")} style={{ color: "#a78bfa", cursor: "pointer" }}>Analyze tab</span> to see negotiation packages.</p></Card>}
            {!paymentPending && result && !negotiation && (
              <Card title="💬 AI Negotiation">
                <p style={{ color: C.muted, marginBottom: 16 }}>Get AI-powered package recommendations tailored to your project constraints.</p>
                <button onClick={negotiate} disabled={negLoading} style={{ ...S.btn, opacity: negLoading ? 0.5 : 1 }}>
                  {negLoading ? <><Spinner />Generating packages...</> : "Generate Packages"}
                </button>
              </Card>
            )}
            {!paymentPending && negotiation && (
              <>
                <Card title="📦 Package Options">
                  <p style={{ margin: "0 0 8px", fontSize: 13, color: C.muted }}>{negotiation.negotiation_summary}</p>
                  {negotiation.cost_drivers?.length > 0 && <p style={{ margin: "0 0 18px", fontSize: 12, color: C.dimmed }}>Key cost drivers: {negotiation.cost_drivers.join(" · ")}</p>}
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    {negotiation.packages?.map((pkg, i) => {
                      const TIER_STYLES = [
                        { accent: "#a78bfa", grad: GRAD.primary, glowCol: "rgba(124,58,237,0.3)" },
                        { accent: "#60a5fa", grad: "linear-gradient(135deg,#2563eb,#38bdf8)", glowCol: "rgba(37,99,235,0.3)" },
                        { accent: "#34d399", grad: GRAD.success, glowCol: "rgba(16,185,129,0.3)" },
                        { accent: "#fcd34d", grad: GRAD.warm, glowCol: "rgba(245,158,11,0.3)" },
                      ];
                      const ts = TIER_STYLES[i % TIER_STYLES.length];
                      const isChosen = chosenPkg === pkg.name;
                      return (
                        <div key={i} className="pkg-card" style={{
                          background: isChosen ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.035)",
                          border: `${isChosen ? "2px solid #10b981" : `1px solid rgba(255,255,255,0.1)`}`,
                          borderRadius: 18, padding: 22, flex: 1, minWidth: 230,
                          boxShadow: isChosen ? "0 0 0 1px #10b981, 0 8px 32px rgba(16,185,129,0.2)" : "none",
                        }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: ts.grad, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, marginBottom: 12, boxShadow: `0 4px 18px ${ts.glowCol}` }}>{pkg.icon}</div>
                          <div style={{ fontWeight: 900, fontSize: "1.05rem", marginBottom: 3, color: C.text }}>{pkg.name} Package</div>
                          <div style={{ fontSize: 11, color: ts.accent, marginBottom: 14, fontWeight: 600, fontStyle: "italic" }}>{pkg.tag}</div>
                          <div style={{ display: "flex", gap: 16, marginBottom: 14, padding: "12px", background: "rgba(255,255,255,0.04)", borderRadius: 10 }}>
                            <div><p style={{ margin: 0, fontSize: 10, color: C.muted, fontWeight: 600, textTransform: "uppercase" }}>Timeline</p><strong style={{ color: C.blueLight, fontSize: "1.1rem" }}>{pkg.timeline_weeks}w</strong></div>
                            <div><p style={{ margin: 0, fontSize: 10, color: C.muted, fontWeight: 600, textTransform: "uppercase" }}>Budget</p><strong style={{ color: C.greenLight, fontSize: "1.1rem" }}>₹{pkg.budget_lakhs}L</strong></div>
                            {pkg.savings_vs_premium > 0 && <div><p style={{ margin: 0, fontSize: 10, color: C.muted, fontWeight: 600, textTransform: "uppercase" }}>Save</p><strong style={{ color: C.yellow, fontSize: "1.1rem" }}>₹{pkg.savings_vs_premium}L</strong></div>}
                          </div>
                          <div style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>
                            <div style={{ fontWeight: 700, color: ts.accent, marginBottom: 6, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em" }}>✅ Included ({pkg.features_included?.length})</div>
                            {pkg.features_included?.slice(0, 3).map((f, idx) => <div key={idx} style={{ marginBottom: 3, display: "flex", gap: 6, alignItems: "baseline" }}><span style={{ color: C.green, fontSize: 10 }}>●</span>{f}</div>)}
                            {pkg.features_included?.length > 3 && <div style={{ color: C.dimmed, fontSize: 11 }}>+{pkg.features_included.length - 3} more features</div>}
                          </div>
                          {pkg.features_deferred?.length > 0 && <div style={{ fontSize: 11, color: C.dimmed, marginBottom: 12 }}>⏳ Deferred: {pkg.features_deferred.slice(0, 2).join(", ")}{pkg.features_deferred.length > 2 && ` +${pkg.features_deferred.length - 2} more`}</div>}
                          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: "auto" }}>
                            <button
                              onClick={async () => {
                                try {
                                  const createRes = await fetch(`${BACKEND}/projects/create`, {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json", ...authHeader },
                                    body: JSON.stringify({
                                      project_title: `${result?.domain?.domain || "Project"} — ${pkg.name}`,
                                      project_description: desc,
                                      domain: result?.domain?.domain,
                                      estimated_budget: pkg.budget_lakhs,
                                      estimated_duration_weeks: pkg.timeline_weeks,
                                    }),
                                  });
                                  const created = await createRes.json();
                                  if (!createRes.ok || !created.project_id) throw new Error(created.detail || "Failed to create project");
                                  setProjectId(created.project_id);
                                  localStorage.setItem("current_project_id", String(created.project_id));
                                  setPaymentPending({
                                    projectId: created.project_id,
                                    amount: pkg.budget_lakhs,
                                    domain: result?.domain?.domain,
                                    pkgName: pkg.name,
                                    features: pkg.features_included || features,
                                    timelineWeeks: pkg.timeline_weeks,
                                  });
                                } catch (e) { setError(e.message); }
                              }}
                              disabled={isChosen}
                              className="btn-primary"
                              style={{ padding: "10px 16px", background: isChosen ? GRAD.success : ts.grad, border: "none", borderRadius: 10, color: "#fff", fontWeight: 700, fontSize: 13, cursor: isChosen ? "default" : "pointer", width: "100%", opacity: isChosen ? 0.8 : 1, boxShadow: isChosen ? "none" : `0 4px 16px ${ts.glowCol}` }}
                            >
                              {isChosen ? "✅ Paid & Accepted" : "💳 Proceed to Payment"}
                            </button>
                            {!isChosen && (
                                <button 
                                    onClick={() => setShowContactDialog({ pkgName: pkg.name })}
                                    style={{ ...S.btnSec, width: "100%", padding: "10px", fontSize: 12, border: `1px solid ${ts.accent}44`, color: ts.accent }}
                                >
                                    👨‍💼 Talk to Expert
                                </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {chosenPkg && <div style={{ marginTop: 16, padding: "14px 18px", background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.25)", borderRadius: 10 }}>
                    <p style={{ margin: "0 0 6px", fontWeight: 700, color: C.green }}>✅ {chosenPkg} Package Accepted!</p>
                    <p style={{ margin: 0, color: C.muted, fontSize: 13 }}>{negotiation.packages?.find(p => p.name === chosenPkg)?.message}</p>
                    {projectId && <p style={{ margin: "8px 0 0", color: C.green, fontSize: 13 }}>Project ID: <strong>#{projectId}</strong> — Engineers can load this in their portal.</p>}
                  </div>}
                  {negotiation.performance_tradeoffs?.length > 0 && (
                    <div style={{ marginTop: 16, padding: 14, background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: 10 }}>
                      <p style={{ margin: "0 0 8px", fontWeight: 700, color: C.yellow, fontSize: 13 }}>⚡ Performance Tradeoffs to Reduce Cost</p>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: C.muted }}>
                        {negotiation.performance_tradeoffs.map((t, i) => <li key={i} style={{ marginBottom: 4 }}>{t}</li>)}
                      </ul>
                    </div>
                  )}
                </Card>

                {/* Customize Package */}
                <Card title="🛠️ Customize Package">
                  <p style={{ margin: "0 0 10px", fontSize: 13, color: C.muted }}>Select exact features to tailor a package. We'll estimate budget and timeline accordingly.</p>
                  <label style={S.label}>Features</label>
                  <TagInput tags={customFeatures} onChange={setCustomFeatures} />
                  <div style={{ marginTop: 12 }}>
                    <button onClick={async () => {
                      if (customLoading) return;
                      setCustomLoading(true); setCustomPkg(null);
                      try {
                        const res = await fetch(`${BACKEND}/projects/negotiate`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json", ...authHeader },
                          body: JSON.stringify({ description: desc, domain: result?.domain?.domain, features: customFeatures, timeline, budget }),
                        });
                        const d = await res.json();
                        const cp = (d.packages || []).find(p => p.name === "Custom");
                        setCustomPkg(cp || null);
                      } catch (e) { setError("Custom package failed: " + e.message); }
                      finally { setCustomLoading(false); }
                    }} style={{ ...S.btnSec }}>
                      {customLoading ? <><Spinner />Estimating...</> : "Estimate Custom Package"}
                    </button>
                  </div>
                  {customPkg && (
                    <div style={{ marginTop: 12 }}>
                      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                        <span style={{ fontSize: 13, color: C.muted }}>Estimate:</span>
                        <span style={{ fontWeight: 800, color: "#60a5fa" }}>{customPkg.details?.total_weeks ?? customPkg.timeline_weeks} weeks</span>
                        <span style={{ fontWeight: 800, color: C.green }}>
                          ₹{Number(customPkg.details?.total_budget_lakhs ?? customPkg.budget_lakhs).toFixed(2)}L
                        </span>
                      </div>
                      {Array.isArray(customPkg.details?.tools_full_stack) && customPkg.details.tools_full_stack.length > 0 && (
                        <div style={{ marginTop: 10 }}>
                          <p style={{ margin: "0 0 6px", fontSize: 12, color: C.muted, fontWeight: 700 }}>Full-Stack Components</p>
                          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: C.muted }}>
                            {customPkg.details.tools_full_stack.slice(0, 8).map((t, i) => <li key={i}>{t}</li>)}
                            {customPkg.details.tools_full_stack.length > 8 && <li>+{customPkg.details.tools_full_stack.length - 8} more</li>}
                          </ul>
                        </div>
                      )}
                      {Array.isArray(customPkg.details?.line_items) && customPkg.details.line_items.length > 0 && (
                        <div style={{ marginTop: 10 }}>
                          <p style={{ margin: "0 0 6px", fontSize: 12, color: C.muted, fontWeight: 700 }}>Feature Line Items</p>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 8 }}>
                            {customPkg.details.line_items.map((li, i) => (
                              <div key={i} style={{ display: "contents" }}>
                                <div style={{ fontSize: 12, color: C.text }}>{li.feature}</div>
                                <div style={{ fontSize: 12, color: "#60a5fa" }}>{li.weeks}w</div>
                                <div style={{ fontSize: 12, color: C.green }}>₹{li.cost_lakhs}L</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <button onClick={async () => {
                        try {
                          const customBudget = Number(customPkg.details?.total_budget_lakhs ?? customPkg.budget_lakhs);
                          const customTimeline = customPkg.details?.total_weeks ?? customPkg.timeline_weeks;
                          const customFeaturesList = (customPkg.details?.line_items || []).map(li => li.feature);
                          const createRes = await fetch(`${BACKEND}/projects/create`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json", ...authHeader },
                            body: JSON.stringify({
                              project_title: `${result?.domain?.domain || "Project"} — Custom`,
                              project_description: desc,
                              domain: result?.domain?.domain,
                              estimated_budget: customBudget,
                              estimated_duration_weeks: customTimeline,
                            }),
                          });
                          const created = await createRes.json();
                          if (!createRes.ok || !created.project_id) throw new Error(created.detail || "Failed to create project");
                          setProjectId(created.project_id);
                          localStorage.setItem("current_project_id", String(created.project_id));
                          setPaymentPending({
                            projectId: created.project_id,
                            amount: customBudget,
                            domain: result?.domain?.domain,
                            pkgName: "Custom",
                            features: customFeaturesList.length > 0 ? customFeaturesList : customFeatures,
                            timelineWeeks: customTimeline,
                          });
                        } catch (e) { setError(e.message); }
                      }} style={{ ...S.btn, padding: "8px 12px", marginTop: 10 }}>
                        💳 Proceed to Payment
                      </button>
                    </div>
                  )}
                </Card>

                <Card title="🤖 AI Chat Negotiation">
                  <p style={{ margin: "0 0 14px", fontSize: 13, color: C.muted }}>Chat with our AI negotiator to find the perfect package. Ask about pricing, features, timelines, or tradeoffs.</p>
                  <ChatPanel 
                    context={{ domain: result?.domain?.domain, customer_budget: budget, customer_timeline: timeline, packages: negotiation.packages }} 
                    token={token} 
                    onContactStaff={() => setShowContactDialog({ pkgName: null })}
                  />
                </Card>
              </>
            )}
          </>
        )}

        {/* ── SPRINTS TAB ─────────────────────────────────────────────────── */}
        {tab === "sprints" && (
          <SprintsView projectId={projectId} token={token} user={user} sprintsInited={sprintsInited} result={result} />
        )}

        {/* ── PROJECTS TAB ───────────────────────────────────────────────── */}
        {tab === "projects" && (
          <ProjectsView token={token} onSelectProject={(pid) => { setProjectId(pid); localStorage.setItem("current_project_id", String(pid)); setTab("sprints"); }} />
        )}
        {tab === "support" && (
          <SupportView token={token} projectId={projectId} user={user} />
        )}
      </div>
      </main>
    </div>

    {isSettingsOpen && <SettingsModal user={user} token={token} onClose={() => setIsSettingsOpen(false)} />}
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
                      <button onClick={() => { setEditingId(c.id); setEditText(c.text); }} style={{ background: "none", border: "none", color: "#a78bfa", cursor: "pointer", fontSize: 10 }}>✎</button>
                      <button onClick={() => deleteComment(c.id)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 10 }}>✕</button>
                    </div>
                  )}
                </div>
              </div>
              {editingId === c.id ? (
                <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                  <input value={editText} onChange={e => setEditText(e.target.value)} style={{ ...S.input, height: 28, fontSize: 11, padding: "4px 8px" }} />
                  <button onClick={() => updateComment(c.id)} style={{ ...S.btnSm, height: 28, background: "#10b981", color: "#fff", border: "none", fontSize: 10 }}>Save</button>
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

/* ─── Customer Sprint View (read-only) ─────────────────────────────────────── */
function SprintsView({ projectId, token, user, sprintsInited, result }) {
  const [sprints, setSprints] = useState([]);
  const [summary, setSummary] = useState(null);
  const [projectStatus, setProjectStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const authHeader = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

  const loadSprints = useCallback(async (idOverride) => {
    const id = idOverride && typeof idOverride !== 'object' ? idOverride : projectId;
    if (!id || !token) return;
    setLoading(true);
    try {
      const [sRes, sumRes, pRes] = await Promise.all([
        fetch(`${BACKEND}/sprints/${id}`, { headers: authHeader }),
        fetch(`${BACKEND}/sprints/${id}/summary`, { headers: authHeader }),
        fetch(`${BACKEND}/projects/${id}`, { headers: authHeader }),
      ]);
      const sData = await sRes.json();
      const sumData = await sumRes.json();
      const pData = await pRes.json();
      
      if (sRes.ok) setSprints(sData.sprints || []);
      if (sumRes.ok) setSummary(sumData);
      if (pRes.ok && pData.status) setProjectStatus(pData.status);
    } catch { }
    finally { setLoading(false); }
  }, [projectId, token, authHeader]);

  useEffect(() => {
    if (projectId) {
      loadSprints();
      const id = setInterval(() => loadSprints(), 15000);
      return () => clearInterval(id);
    }
  }, [loadSprints, projectId]);

  if (!projectId) return (
    <Card><div style={{ textAlign: "center", padding: 40 }}>
      <div style={{ fontSize: "3rem", marginBottom: 16 }}>📋</div>
      <p style={{ color: C.muted }}>Select or create a project to view its sprint status. Engineers will update progress at <a href="http://localhost:3001" style={{ color: "#a78bfa" }} target="_blank" rel="noreferrer">localhost:3001</a>.</p>
    </div></Card>
  );

  const pct = summary?.percent || 0;
  const circ = 283 - (283 * pct / 100);

  return (
    <>
      {projectStatus === "COMPLETED" && (
        <div className="fade-in" style={{
          ...S.card, background: "rgba(16,185,129,0.12)", border: `1px solid ${C.green}66`,
          padding: "20px 24px", marginBottom: 20, display: "flex", alignItems: "center", gap: 18
        }}>
          <div style={{ fontSize: "2rem" }}>🎉</div>
          <div>
            <h3 style={{ margin: "0 0 4px", fontSize: "1.2rem", fontWeight: 900, color: C.green }}>Project Successfully Completed!</h3>
            <p style={{ margin: 0, fontSize: 13, color: C.muted }}>Congratulations! Your project is finished. All sprints have been delivered. You can view the final metrics in the Projects tab.</p>
          </div>
        </div>
      )}

      {summary && (
        <div style={{ display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
          {[
            { label: "Total Sprints", val: summary.total, col: "#a78bfa" },
            { label: "Completed", val: summary.completed, col: C.green },
            { label: "In Progress", val: summary.in_progress, col: C.blue },
            { label: "Pending", val: summary.pending, col: C.muted },
          ].map(s => (
            <div key={s.label} style={{ ...S.card, flex: 1, minWidth: 130, marginBottom: 0, textAlign: "center", padding: "18px 14px" }}>
              <div style={{ fontSize: "1.8rem", fontWeight: 800, color: s.col }}>{s.val}</div>
              <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
          <div style={{ ...S.card, minWidth: 130, padding: "18px 14px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", marginBottom: 0 }}>
            <svg width={80} height={80} style={{ transform: "rotate(-90deg)" }}>
              <circle cx={40} cy={40} r={34} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={8} />
              <circle cx={40} cy={40} r={34} fill="none" stroke={pct >= 80 ? C.green : pct >= 50 ? C.blue : C.yellow} strokeWidth={8} strokeDasharray={283} strokeDashoffset={circ} strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.8s ease" }} />
            </svg>
            <div style={{ fontSize: "1.1rem", fontWeight: 800, marginTop: 4 }}>{pct}%</div>
            <div style={{ fontSize: 11, color: C.muted }}>Complete</div>
          </div>
        </div>
      )}

      <Card title="📋 Sprint Progress (Live)" style={{ marginBottom: 20 }}>
        <p style={{ margin: "0 0 14px", fontSize: 13, color: C.muted }}>Engineers update sprint status at localhost:3001. This view refreshes every 15 seconds.</p>
        {loading && sprints.length === 0 && <div style={{ color: C.muted, fontSize: 13 }}><Spinner />Loading sprints...</div>}
        {sprints.map(s => (
          <div key={s.id} style={{ borderLeft: `3px solid ${s.status === "completed" ? C.green : s.status === "in_progress" ? C.blue : C.border}`, paddingLeft: 16, marginBottom: 16, background: s.status === "completed" ? "rgba(16,185,129,0.05)" : s.status === "in_progress" ? "rgba(37,99,235,0.05)" : "rgba(255,255,255,0.02)", borderRadius: "0 10px 10px 0", padding: "14px 14px 14px 16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <strong style={{ color: "#a78bfa" }}>Sprint {s.sprint_num}</strong>
                {s.goal && <span style={{ fontSize: 12, color: C.muted }}>— {s.goal}</span>}
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 12, color: C.dimmed }}>Wk {s.start_week}–{s.end_week}</span>
                <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: s.status === "completed" ? "rgba(16,185,129,0.15)" : s.status === "in_progress" ? "rgba(37,99,235,0.15)" : "rgba(255,255,255,0.08)", color: s.status === "completed" ? C.green : s.status === "in_progress" ? C.blue : C.muted }}>
                  {s.status === "completed" ? "✅ Done" : s.status === "in_progress" ? "🔄 In Progress" : "⏸ Pending"}
                </span>
                {s.risk_severity && <span style={S.badge(s.risk_severity)}>{s.risk_severity}</span>}
              </div>
            </div>
            <div style={{ fontSize: 12, color: C.text, marginBottom: s.risk_notes?.length > 0 ? 10 : 0 }}>{s.modules?.slice(0, 4).join(" · ")}{s.modules?.length > 4 && ` +${s.modules.length - 4} more`}</div>
            {s.risk_summary && <p style={{ margin: "6px 0 4px", fontSize: 12, color: C.muted, fontStyle: "italic" }}>{s.risk_summary}</p>}
            {s.risk_notes?.length > 0 && (
              <details style={{ marginTop: 6 }}>
                <summary style={{ cursor: "pointer", fontSize: 12, color: "#a78bfa" }}>🔍 View AI Risk Assessment</summary>
                <div style={{ marginTop: 8, fontSize: 12, color: C.muted, lineHeight: 1.7 }}>
                  {s.risk_notes.map((r, i) => <div key={i} style={{ marginBottom: 4 }}>• {r}</div>)}
                  {s.engineer_notes?.length > 0 && <><strong style={{ color: C.text, display: "block", marginTop: 8, marginBottom: 4 }}>Engineer Notes:</strong>{s.engineer_notes.map((n, i) => <div key={i} style={{ marginBottom: 4 }}>→ {n}</div>)}</>}
                </div>
              </details>
            )}
            {/* Comments Section */}
            <CommentsSection sprintId={s.id} token={token} user={user} />
          </div>
        ))}
      </Card>
    </>
  );
}

export default App;
 
/* ─── Support View ──────────────────────────────────────────────────────────── */
function SupportView({ token, projectId, user }) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null); // ticket id
  const [replyText, setReplyText] = useState("");
  const authHeader = useMemo(() => ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" }), [token]);

  const loadQueries = useCallback(async () => {
    if (!token || !user) return;
    try {
      const res = await fetch(`${BACKEND}/staff/my-queries`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setQueries(data.queries || []);
    } catch (err) {
      console.error("Failed to load queries:", err);
    }
  }, [token, user]);

  useEffect(() => { 
    if (token && user) {
      loadQueries();
      const id = setInterval(loadQueries, 10000); // Poll every 10s for new replies
      return () => clearInterval(id);
    }
  }, [loadQueries, token, user]);

  const submit = async () => {
    if (!subject.trim() || !message.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND}/staff/submit-query`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subject, message, priority, project_id: projectId }),
      });
      if (res.ok) {
        setSuccess(true);
        setSubject(""); setMessage(""); setPriority("MEDIUM");
        loadQueries();
        setTimeout(() => setSuccess(false), 5000);
      }
    } catch (err) {
      console.error("Query submission failed:", err);
    }
    finally { setLoading(false); }
  };

  const sendReply = async (queryId) => {
    if (!replyText.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND}/staff/queries/${queryId}/customer-reply?message=${encodeURIComponent(replyText)}`, {
        method: "POST", headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setReplyText("");
        setReplyingTo(null);
        loadQueries();
      }
    } catch {}
    finally { setLoading(false); }
  };

  return (
    <div className="fade-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
        <h2 style={{ margin: 0, fontWeight: 900 }}>Customer Support</h2>
        <div style={{ background: "rgba(124,58,237,0.1)", padding: "10px 20px", borderRadius: 16, border: `1px solid ${C.purple}22`, color: C.purpleLight, fontSize: 13, fontWeight: 700 }}>
          {queries.filter(q => q.status !== "CLOSED").length} Active Tickets
        </div>
      </div>

      <div className="grid-1-mobile" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 32, alignItems: "start" }}>
        {/* Left: Ticket History */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {queries.length === 0 ? (
            <Card title="🕒 Ticket History">
              <div style={{ textAlign: "center", padding: 60, opacity: 0.5 }}>
                <div style={{ fontSize: 40, marginBottom: 16 }}>📜</div>
                <p>No past tickets found.</p>
              </div>
            </Card>
          ) : queries.map(q => (
            <Card key={q.id} title={`Ticket #${q.id.toString().padStart(4, '0')}`} style={{ borderLeft: `6px solid ${q.status === "CLOSED" ? C.green : C.purple}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: "#fff", marginBottom: 4 }}>{q.subject}</div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: 10, fontWeight: 800, color: q.status === "CLOSED" ? C.green : C.blue, background: "rgba(255,255,255,0.03)", padding: "4px 10px", borderRadius: 8 }}>{q.status}</span>
                    <span style={{ fontSize: 10, color: C.dimmed }}>Opened on {new Date(q.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24, padding: 20, background: "rgba(0,0,0,0.2)", borderRadius: 20, border: `1px solid ${C.border}` }}>
                {q.messages?.map((m, idx) => (
                  <div key={idx} style={{ 
                    alignSelf: m.sender_role === "customer" ? "flex-end" : "flex-start",
                    maxWidth: "85%",
                    background: m.sender_role === "customer" ? "rgba(124,58,237,0.1)" : "rgba(255,255,255,0.05)",
                    padding: "12px 16px",
                    borderRadius: 16,
                    border: `1px solid ${m.sender_role === "customer" ? "rgba(124,58,237,0.2)" : C.border}`
                  }}>
                    <div style={{ fontSize: 10, fontWeight: 800, color: m.sender_role === "customer" ? C.purpleLight : C.green, marginBottom: 4, textTransform: "uppercase" }}>
                      {m.sender_role === "customer" ? "You" : "Staff Support"}
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.5 }}>{m.message}</div>
                    <div style={{ fontSize: 9, color: C.dimmed, marginTop: 6, textAlign: "right" }}>{new Date(m.created_at).toLocaleString()}</div>
                  </div>
                ))}
              </div>

              {q.status !== "CLOSED" && (
                <div style={{ display: "flex", gap: 12 }}>
                  {replyingTo === q.id ? (
                    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
                      <textarea value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Type your reply..." style={{ ...S.input, height: 100, resize: "none" }} />
                      <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
                        <button onClick={() => setReplyingTo(null)} style={S.btnSec}>Cancel</button>
                        <button onClick={() => sendReply(q.id)} disabled={loading || !replyText.trim()} style={{ ...S.btn, padding: "10px 20px" }}>
                          {loading ? <Spinner /> : "Send Reply"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setReplyingTo(q.id)} style={{ ...S.btn, background: GRAD.accent, width: "100%", padding: 12 }}>✍️ Reply to Thread</button>
                  )}
                </div>
              )}
              {q.status === "CLOSED" && (
                <div style={{ textAlign: "center", padding: "12px", background: "rgba(16,185,129,0.05)", borderRadius: 12, border: `1px solid ${C.green}22`, color: C.green, fontSize: 12, fontWeight: 700 }}>
                  This ticket has been resolved and closed.
                </div>
              )}
            </Card>
          ))}
        </div>

        {/* Right: New Ticket */}
        <Card title="🎫 Open a New Ticket" icon="✍️">
          <div style={{ marginBottom: 20 }}>
            <label style={S.label}>Subject</label>
            <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="What do you need help with?" style={S.input} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={S.label}>Priority</label>
            <select value={priority} onChange={e => setPriority(e.target.value)} style={{ ...S.input, appearance: "none" }}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={S.label}>Message</label>
            <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Describe your doubt or query in detail..." style={{ ...S.input, height: 120, resize: "none" }} />
          </div>
          {success && <div style={{ marginBottom: 20, padding: 14, background: "rgba(16,185,129,0.1)", color: C.green, borderRadius: 12, fontSize: 13, textAlign: "center", fontWeight: 700 }}>✅ Query submitted successfully! Our staff will reply soon.</div>}
          <button onClick={submit} disabled={loading || !subject || !message} style={{ ...S.btn, width: "100%", padding: 14 }}>{loading ? <Spinner /> : "Submit Query"}</button>
        </Card>
      </div>
    </div>
  );
}

/* ─── Projects View ─────────────────────────────────────────────────────────── */
function ProjectsView({ token, onSelectProject }) {
  const [data, setData] = useState({ finished: [], ongoing: [], future: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const authHeader = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

  useEffect(() => {
    const load = async () => {
      setLoading(true); setError("");
      try {
        const res = await fetch(`${BACKEND}/projects/my`, { headers: authHeader });
        const d = await res.json();
        if (!res.ok) {
          const msg = typeof d.detail === "string" ? d.detail : (d.detail ? JSON.stringify(d.detail) : "Failed to load projects");
          throw new Error(msg);
        }
        setData(d);
      } catch (e) { setError(e.message); }
      finally { setLoading(false); }
    };
    load();
  }, [token]);

  const ProjectList = ({ title, icon, items, emptyMsg }) => (
    <div style={{ marginBottom: 32 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: "1.3rem" }}>{icon}</span>
        <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 800, color: C.text }}>{title}</h3>
        <span style={{ padding: "2px 8px", borderRadius: 999, background: "rgba(255,255,255,0.06)", fontSize: 11, color: C.muted, fontWeight: 700 }}>{items.length}</span>
      </div>
      {items.length === 0 ? (
        <div style={{ padding: 20, background: "rgba(255,255,255,0.02)", border: `1px dashed ${C.border}`, borderRadius: 12, textAlign: "center", color: C.dimmed, fontSize: 13 }}>
          {emptyMsg}
        </div>
      ) : (
        <div className="grid">
          {items.map((p) => (
            <div
              key={p.project_id}
              className="card-hover"
              style={{ ...S.card, marginBottom: 0, cursor: "pointer", border: p.status === "COMPLETED" ? `1px solid ${C.green}44` : `1px solid ${C.border}` }}
              onClick={() => onSelectProject(p.project_id)}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ color: "#a78bfa" }}>#{p.project_id}</strong>
                <span style={{ 
                  padding: "3px 8px", borderRadius: 6, fontSize: 10, fontWeight: 800, 
                  background: p.status === "COMPLETED" ? "rgba(16,185,129,0.15)" : p.status === "DRAFT" ? "rgba(255,255,255,0.08)" : "rgba(37,99,235,0.15)",
                  color: p.status === "COMPLETED" ? C.green : p.status === "DRAFT" ? C.muted : C.blue
                }}>
                  {p.status}
                </span>
              </div>
              <div style={{ fontSize: 13, color: C.text, marginTop: 8, fontWeight: 700 }}>{p.title || p.domain}</div>
              <div style={{ display: "flex", gap: 12, marginTop: 10, fontSize: 12, color: C.muted }}>
                <span title="Timeline">⏱ {p.duration_weeks}w</span>
                <span title="Budget">💰 ₹{Number(p.budget ?? 0).toFixed(2)}L</span>
                <span title="Domain">🎯 {p.domain}</span>
              </div>
              {/* Invoice & Certificate Buttons (Only after payment/approval) */}
              {!["DRAFT", "PENDING_PAYMENT"].includes(p.status) && (
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${C.border}`, display: "flex", gap: 8 }}>
                  <button 
                    className="btn-hover"
                    onClick={(e) => { e.stopPropagation(); window.open(`${BACKEND}/projects/${p.project_id}/invoice`, "_blank"); }}
                    style={{ ...S.btnSm, flex: 1, background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, color: C.text }}
                  >
                    📄 Invoice
                  </button>
                  {p.status === "COMPLETED" && (
                    <button 
                      className="btn-hover"
                      onClick={(e) => { e.stopPropagation(); window.open(`${BACKEND}/projects/${p.project_id}/certificate`, "_blank"); }}
                      style={{ ...S.btnSm, flex: 1, background: GRAD.primary, border: "none", color: "#fff" }}
                    >
                      🏆 Certificate
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="fade-in">
      <Card title="Project Gallery">
        <p style={{ margin: "0 0 24px", fontSize: 13, color: C.muted }}>Manage your active deliveries, view finished project metrics, and plan future roadmap extensions.</p>
        
        {error && <div style={{ padding: "12px 16px", borderRadius: 10, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: C.red, fontSize: 13, marginBottom: 20 }}>❌ {error}</div>}
        
        {loading ? (
          <div className="grid">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
          </div>
        ) : (
          <>
            <ProjectList 
              title="Ongoing Projects" 
              icon="🚀" 
              items={data.ongoing} 
              emptyMsg="No projects currently in development. Analyze a project to get started!" 
            />
            
            <ProjectList 
              title="Finished Projects" 
              icon="🏆" 
              items={data.finished} 
              emptyMsg="Projects you've completed will appear here once finalized by the engineers." 
            />
            
            <ProjectList 
              title="Future Projects" 
              icon="📝" 
              items={data.future} 
              emptyMsg="Draft projects and roadmaps awaiting package selection." 
            />
          </>
        )}
      </Card>
    </div>
  );
}


/* ─── General Roadmap Outline ──────────────────────────────────────────────── */
function GeneralRoadmapOutline({ domain, features, token }) {
  const [data, setData] = useState({ phases: [], total_weeks: 0 });
  const [loading, setLoading] = useState(false);
  const authHeader = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

  const PHASE_COLORS = [
    { bg: "rgba(124,58,237,0.1)", border: "rgba(124,58,237,0.3)", text: "#a78bfa", bar: "linear-gradient(90deg, #7c3aed, #a78bfa)" },
    { bg: "rgba(37,99,235,0.1)",  border: "rgba(37,99,235,0.3)",  text: "#60a5fa", bar: "linear-gradient(90deg, #2563eb, #60a5fa)" },
    { bg: "rgba(16,185,129,0.08)", border: "rgba(16,185,129,0.3)", text: "#34d399", bar: "linear-gradient(90deg, #10b981, #34d399)" },
    { bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.3)", text: "#fcd34d", bar: "linear-gradient(90deg, #f59e0b, #fcd34d)" },
    { bg: "rgba(239,68,68,0.08)",  border: "rgba(239,68,68,0.3)",  text: "#fca5a5", bar: "linear-gradient(90deg, #ef4444, #fca5a5)" },
  ];

  const featuresKey = JSON.stringify(features);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      console.log("Loading roadmap for:", domain, features);
      try {
        const res = await fetch(`${BACKEND}/projects/roadmap-outline`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeader },
          body: JSON.stringify({ domain, features }),
        });
        const d = await res.json();
        console.log("Roadmap Outline Data:", d);
        setData({ phases: d.phases || [], total_weeks: d.total_weeks || 10 });
      } catch (err) {
        console.error("Failed to load roadmap outline:", err);
      }
      finally { setLoading(false); }
    };
    if (domain) load();
  }, [domain, featuresKey, token]); // Fixed dependency array and added token

  const domainIcon = DOMAIN_ICONS[domain] || "🚀";
  const { phases, total_weeks } = data;

  return (
    <div style={{ ...S.card, marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <div style={{ width: 44, height: 44, borderRadius: 14, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, boxShadow: "0 8px 24px rgba(124,58,237,0.3)" }}>{domainIcon}</div>
        <div>
          <p style={{ margin: 0, fontSize: "0.7rem", fontWeight: 800, color: "#a78bfa", textTransform: "uppercase", letterSpacing: "0.1em" }}>Visual Roadmap Blueprint</p>
          <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 900, color: C.text }}>{domain} — Development Timeline</h3>
        </div>
      </div>

      {loading ? (
        <div style={{ height: 300, display: "flex", flexDirection: "column", gap: 12 }}>
          {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ width: `${100-i*10}%`, height: 40, borderRadius: 8 }} />)}
        </div>
      ) : phases.length === 0 ? (
        <p style={{ color: C.muted, fontSize: 13, textAlign: "center", padding: 40 }}>No outline available for this domain.</p>
      ) : (
        <div style={{ position: "relative", overflowX: "auto", paddingBottom: 10 }}>
          {/* Timeline Header */}
          <div style={{ display: "flex", marginBottom: 20, borderBottom: `1px solid ${C.border}`, paddingBottom: 8 }}>
            <div style={{ width: 180, flexShrink: 0, fontSize: 11, fontWeight: 800, color: C.dimmed, textTransform: "uppercase" }}>Phase / Modules</div>
            <div style={{ flex: 1, display: "flex", position: "relative" }}>
              {Array.from({ length: total_weeks }).map((_, i) => (
                <div key={i} style={{ flex: 1, textAlign: "center", fontSize: 10, fontWeight: 700, color: C.dimmed, borderLeft: i > 0 ? `1px solid rgba(255,255,255,0.03)` : "none" }}>
                  W{i + 1}
                </div>
              ))}
            </div>
          </div>

          {/* Gantt Rows */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {phases.map((ph, i) => {
              const col = PHASE_COLORS[i % PHASE_COLORS.length];
              const startPct = ((ph.start_week - 1) / total_weeks) * 100;
              const widthPct = (ph.duration / total_weeks) * 100;
              
              return (
                <div key={i} style={{ display: "flex", alignItems: "flex-start" }}>
                  <div style={{ width: 180, flexShrink: 0, paddingRight: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: col.text, marginBottom: 4 }}>{ph.name}</div>
                    <div style={{ fontSize: 10, color: C.dimmed, lineHeight: 1.4 }}>
                      {(ph.modules || []).slice(0, 2).join(", ")}{ph.modules?.length > 2 ? "..." : ""}
                    </div>
                  </div>
                  
                  <div style={{ flex: 1, position: "relative", height: 36, display: "flex", alignItems: "center" }}>
                    {/* Grid Lines */}
                    <div style={{ position: "absolute", inset: 0, display: "flex" }}>
                      {Array.from({ length: total_weeks }).map((_, j) => (
                        <div key={j} style={{ flex: 1, borderLeft: `1px solid rgba(255,255,255,0.03)`, height: "100%" }} />
                      ))}
                    </div>
                    
                    {/* GANTT BAR */}
                    <div 
                      className="fade-in"
                      style={{ 
                        position: "absolute", 
                        left: `${startPct}%`, 
                        width: `${widthPct}%`, 
                        height: 24, 
                        background: col.bar, 
                        borderRadius: 6, 
                        boxShadow: `0 4px 12px rgba(0,0,0,0.2)`,
                        display: "flex",
                        alignItems: "center",
                        padding: "0 10px",
                        zIndex: 2,
                        transition: "all 0.3s ease"
                      }}
                    >
                      <span style={{ fontSize: 9, fontWeight: 900, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {ph.duration} Weeks
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          <p style={{ marginTop: 28, fontSize: 11, color: C.dimmed, textAlign: "center", fontStyle: "italic" }}>
            💡 This Visual Roadmap Blueprint uses a {total_weeks}-week estimation for the {domain} domain. 
            Choose a package to refine this timeline with specific sprint dates.
          </p>
        </div>
      )}
    </div>
  );
}

