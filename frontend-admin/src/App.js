import { useState, useEffect, useRef } from "react";
import AdminDashboard from "./AdminDashboard";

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

  /* ── Utility Classes ───────────────────────── */
  .fade-in { animation: fadeIn 0.4s ease-out; }
  .fade-up { animation: fadeUp 0.6s cubic-bezier(0.2, 1, 0.2, 1) both; }
  .scale-in { animation: scaleIn 0.5s cubic-bezier(0.2, 1, 0.2, 1) both; }
  .btn-hover { transition: all 0.3s cubic-bezier(0.2, 1, 0.2, 1); }
  .btn-hover:hover { opacity:0.9; transform:translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.3); }
  .btn-hover:active { transform: translateY(0); }
  
  .card-hover { transition: all 0.4s cubic-bezier(0.2, 1, 0.2, 1); }
  .card-hover:hover { transform: translateY(-6px); box-shadow: 0 20px 40px rgba(0,0,0,0.4); border-color: rgba(255,255,255,0.2) !important; }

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
    border: "rgba(255,255,255,0.08)",
    purple: "#7c3aed",
    blue: "#2563eb",
    yellow: "#f59e0b",
    red: "#ef4444",
    text: "#e8e8f0",
    muted: "#94a3b8",
    dimmed: "#64748b",
};

const S = {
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
        background: `linear-gradient(90deg,${C.yellow},${C.red})`,
        border: "none",
        borderRadius: 10,
        color: "#fff",
        fontWeight: 700,
        fontSize: 14,
        cursor: "pointer",
        fontFamily: "Inter,sans-serif",
        boxShadow: `0 4px 16px rgba(245,158,11,0.3)`,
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
};

function Spinner() { return <span style={S.spinner} />; }

/* ─── Settings Modal ────────────────────────────────────────────────────────── */
function SettingsModal({ user, onClose }) {
    const [activeTab, setActiveTab] = useState("profile");
    const [formData, setForm] = useState({ name: user.name, email: user.email });

    return (
        <div className="fade-in" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div className="scale-in" style={{ width: "100%", maxWidth: 640, padding: 0, overflow: "hidden", display: "flex", height: 480, background: "#0a0a20", border: `1px solid ${C.border}`, borderRadius: 20, boxShadow: "0 24px 80px rgba(0,0,0,0.6)" }}>
                <div style={{ width: 180, background: "rgba(255,255,255,0.02)", borderRight: `1px solid ${C.border}`, padding: "24px 12px" }}>
                    <div style={{ fontWeight: 900, fontSize: "1rem", color: C.yellow, marginBottom: 20, paddingLeft: 12 }}>Settings</div>
                    {["profile", "preferences", "security"].map(t => (
                        <button key={t} onClick={() => setActiveTab(t)} style={{
                            width: "100%", padding: "12px 16px", borderRadius: 10, border: "none", textAlign: "left", fontSize: 13, fontWeight: 600,
                            background: activeTab === t ? "rgba(245,158,11,0.1)" : "transparent",
                            color: activeTab === t ? C.yellow : C.muted, cursor: "pointer", textTransform: "capitalize"
                        }}>{t}</button>
                    ))}
                </div>
                <div style={{ flex: 1, padding: 32, display: "flex", flexDirection: "column" }}>
                    <div style={{ flex: 1 }}>
                        <h3 style={{ margin: "0 0 20px" }}>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</h3>
                        {activeTab === "profile" && (
                            <div className="fade-in">
                                <div style={{ marginBottom: 16 }}>
                                    <label style={S.label}>Admin Name</label>
                                    <input value={formData.name} onChange={e => setForm({...formData, name: e.target.value})} style={S.input} />
                                </div>
                                <div>
                                    <label style={S.label}>Email Address</label>
                                    <input value={formData.email} disabled style={{ ...S.input, opacity: 0.5 }} />
                                </div>
                            </div>
                        )}
                        {activeTab === "preferences" && <div className="fade-in" style={{ color: C.muted, fontSize: 14 }}>System-wide preferences and dashboard limits.</div>}
                        {activeTab === "security" && <div className="fade-in" style={{ color: C.muted, fontSize: 14 }}>Password and two-factor authentication settings.</div>}
                    </div>
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                        <button onClick={onClose} style={S.btnSm}>Cancel</button>
                        <button onClick={onClose} style={S.btn}>Save</button>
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
                <div style={{ fontSize: 11, color: C.dimmed }}>{user.role.toUpperCase()}</div>
            </div>
            <div style={{ padding: 6 }}>
                <button onClick={() => { onSettings(); onClose(); }} style={{ width: "100%", padding: "10px 12px", background: "transparent", border: "none", color: C.text, textAlign: "left", fontSize: 13, cursor: "pointer", borderRadius: 8 }} className="drop-item">⚙️ Settings</button>
                <button onClick={() => { onSettings(); onClose(); }} style={{ width: "100%", padding: "10px 12px", background: "transparent", border: "none", color: C.text, textAlign: "left", fontSize: 13, cursor: "pointer", borderRadius: 8 }} className="drop-item">👤 Profile</button>
            </div>
            <div style={{ padding: 6, borderTop: `1px solid ${C.border}` }}>
                <button onClick={logout} style={{ width: "100%", padding: "10px 12px", background: "transparent", border: "none", color: C.red, textAlign: "left", fontSize: 13, fontWeight: 700, cursor: "pointer", borderRadius: 8 }} className="drop-item">🚪 Sign Out</button>
            </div>
            <style>{`.drop-item:hover { background: rgba(255,255,255,0.05); }`}</style>
        </div>
    );
}

/* ─── Admin Login Page ─────────────────────────────────────────────────────── */
function AdminLoginPage({ onLogin }) {
    const [email, setEmail] = useState("");
    const [pass, setPass] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const submit = async () => {
        if (!email || !pass) return;
        setLoading(true); setError("");
        try {
            const res = await fetch(`${BACKEND}/auth/login-admin`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password: pass }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Failed");
            if (data.user.role !== "admin") throw new Error("Admin account required.");
            localStorage.setItem("admin_token", data.token);
            localStorage.setItem("admin_user", JSON.stringify(data.user));
            onLogin(data.user, data.token);
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    return (
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#0a0614,#1a0a2e,#0a0614)", fontFamily: "Inter,sans-serif", padding: 20 }}>
            <div className="full-mobile" style={{ width: "100%", maxWidth: 440 }}>
                <div style={{ textAlign: "center", marginBottom: 40 }}>
                    <div style={{
                        width: 64, height: 64, borderRadius: 20, background: "linear-gradient(135deg,#f59e0b,#d97706)",
                        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 20px",
                        boxShadow: "0 8px 32px rgba(245,158,11,0.3)", animation: "float 6s ease-in-out infinite"
                    }}>👑</div>
                    <h1 style={{ margin: 0, fontSize: "2.2rem", fontWeight: 900, color: "#f59e0b", letterSpacing: "-0.03em" }}>Admin Portal</h1>
                    <p style={{ margin: "8px 0 0", fontSize: 15, color: C.muted, fontWeight: 500 }}>Global operations & user management</p>
                </div>

                <div className="p-sm-mobile" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(245,158,11,0.15)", borderRadius: 28, padding: "44px 40px", backdropFilter: "blur(24px)", boxShadow: "0 24px 100px rgba(0,0,0,0.6)" }}>
                    <div className="fade-in">
                        <div style={{ marginBottom: 20 }}>
                            <label style={{ ...S.label, color: "#d4a44a" }}>Admin Email</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@company.com" style={{ ...S.input, padding: "14px 18px", borderColor: "rgba(245,158,11,0.2)" }} />
                        </div>
                        <div style={{ marginBottom: 32 }}>
                            <label style={{ ...S.label, color: "#d4a44a" }}>Password</label>
                            <input type="password" value={pass} onChange={e => setPass(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} placeholder="••••••••" style={{ ...S.input, padding: "14px 18px", borderColor: "rgba(245,158,11,0.2)" }} />
                        </div>

                        {error && (
                            <div style={{ marginBottom: 24, padding: "14px", borderRadius: 14, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: C.red, fontSize: 13, textAlign: "center", fontWeight: 500 }}>
                                {error}
                            </div>
                        )}

                        <button className="btn-hover" onClick={submit} disabled={loading || !email || !pass} style={{ ...S.btn, width: "100%", padding: 16, fontSize: 16, fontWeight: 800, letterSpacing: "0.02em", background: "linear-gradient(90deg,#f59e0b,#d97706)", border: "none", color: "#fff" }}>
                            {loading ? <><Spinner /> Verifying...</> : "Admin Sign In →"}
                        </button>
                    </div>

                    <div style={{ textAlign: "center", marginTop: 28, borderTop: "1px solid rgba(245,158,11,0.1)", paddingTop: 20 }}>
                        <p style={{ margin: 0, color: C.dimmed, fontSize: 12, fontWeight: 500 }}>
                            Customer app: <a href="http://localhost:3000" style={{ color: "#a78bfa", textDecoration: "none" }} target="_blank" rel="noreferrer">3000</a> |
                            Engineer portal: <a href="http://localhost:3001" style={{ color: "#a78bfa", textDecoration: "none" }} target="_blank" rel="noreferrer">3001</a> |
                            Staff Central: <a href="http://localhost:3003" style={{ color: "#10b981", textDecoration: "none" }} target="_blank" rel="noreferrer">3003</a>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ─── Main Admin App ────────────────────────────────────────────────────────── */
export default function App() {
    const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("admin_user")); } catch { return null; } });
    const [token, setToken] = useState(() => localStorage.getItem("admin_token") || "");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const onLogin = (u, t) => { setUser(u); setToken(t); };
    const logout = () => {
        localStorage.removeItem("admin_token");
        localStorage.removeItem("admin_user");
        setUser(null); setToken("");
    };

    if (!user) return <AdminLoginPage onLogin={onLogin} />;

    return (
        <div style={{ minHeight: "100vh", background: `linear-gradient(135deg,${C.bg},#0f0a2a,${C.bg})`, fontFamily: "Inter,sans-serif", color: C.text }}>
            <style>{GLOBAL_CSS}</style>
            <header style={{ height: 64, padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(255,255,255,0.03)", borderBottom: `1px solid ${C.border}`, backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 100 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <button 
                        className="hide-desktop"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        style={{ background: "none", border: "none", color: C.text, fontSize: 24, cursor: "pointer", display: "none" }}
                    >
                        {isMenuOpen ? "✕" : "☰"}
                    </button>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: `linear-gradient(135deg,#f59e0b,#ef4444)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>📊</div>
                        <div className="hide-mobile">
                            <div style={{ fontWeight: 900, fontSize: "1.05rem", background: `linear-gradient(90deg,#f59e0b,#ef4444)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Admin Dashboard</div>
                            <div style={{ fontSize: 11, color: C.dimmed, fontWeight: 600 }}>Global Operations</div>
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ position: "relative" }}>
                        <div 
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", padding: "4px 8px", borderRadius: 12 }}
                            className="drop-item"
                        >
                            <div style={{ textAlign: "right", marginRight: 8 }} className="hide-mobile">
                                <div style={{ fontSize: 13, fontWeight: 800, color: C.text }}>{user.name}</div>
                                <div style={{ fontSize: 10, color: C.dimmed }}>System Administrator</div>
                            </div>
                            <div style={{
                                width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg,#f59e0b,#ef4444)`,
                                display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13, boxShadow: "0 4px 12px rgba(245,158,11,0.3)",
                                border: `2px solid ${isDropdownOpen ? C.yellow : "transparent"}`, transition: "0.2s"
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
                        <div style={{ fontSize: 13, color: C.dimmed }}>System Administrator</div>
                    </div>
                    <button onClick={() => { setIsSettingsOpen(true); setIsMenuOpen(false); }} style={{ ...S.btnSm, marginTop: 24, padding: 14 }}>⚙️ Settings</button>
                    <button onClick={logout} style={{ ...S.btn, marginTop: 12, background: "rgba(239,68,68,0.1)", border: `1px solid ${C.red}44`, color: C.red }}>Sign Out</button>
                </div>
            )}

            <main style={{ width: "100%", padding: "24px 24px 60px" }} className="p-sm-mobile">
                <AdminDashboard token={token} />
            </main>

            {isSettingsOpen && <SettingsModal user={user} onClose={() => setIsSettingsOpen(false)} />}
        </div>
    );
}
