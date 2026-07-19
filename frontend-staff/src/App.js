import { useState, useCallback, useEffect, useMemo, useRef } from "react";

const BACKEND = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";

/* ─── Global CSS ────────────────────────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  *, *::before, *::after { box-sizing: border-box; }
  body { 
    margin: 0; 
    background: #02020a; 
    font-family: 'Plus Jakarta Sans', sans-serif; 
    color: #f1f1f7; 
    overflow-x: hidden;
  }
  
  @keyframes fadeIn { from { opacity:0;transform:translateY(15px); } to { opacity:1;transform:translateY(0); } }
  @keyframes dropIn { from { opacity: 0; transform: translateY(-15px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes slideIn { from { transform: translateX(30px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
  @keyframes float { 0%,100%{transform:translateY(0) rotate(0deg);} 50%{transform:translateY(-15px) rotate(1deg);} }
  @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(16,185,129,0.4); } 70% { box-shadow: 0 0 0 15px rgba(16,185,129,0); } 100% { box-shadow: 0 0 0 0 rgba(16,185,129,0); } }
  @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
  @keyframes blob-float { 
    0%, 100% { transform: translate(0, 0) scale(1); }
    33% { transform: translate(30px, -50px) scale(1.1); }
    66% { transform: translate(-20px, 20px) scale(0.9); }
  }

  .fade-in { animation: fadeIn 0.6s cubic-bezier(0.2, 1, 0.2, 1) forwards; }
  .drop-in { animation: dropIn 0.5s cubic-bezier(0.2, 1, 0.2, 1) forwards; }
  .slide-in { animation: slideIn 0.5s cubic-bezier(0.2, 1, 0.2, 1) forwards; }
  .slide-up { animation: slideUp 0.7s cubic-bezier(0.2, 1, 0.2, 1) forwards; }

  .btn-hover { transition: all 0.4s cubic-bezier(0.2, 1, 0.2, 1); }
  .btn-hover:hover { transform: translateY(-3px) scale(1.02); box-shadow: 0 15px 35px rgba(16,185,129,0.3); }
  .btn-hover:active { transform: translateY(-1px) scale(0.98); }
  
  .card-hover { transition: all 0.5s cubic-bezier(0.2, 1, 0.2, 1); position: relative; }
  .card-hover:hover { transform: translateY(-8px); border-color: rgba(16,185,129,0.3) !important; box-shadow: 0 25px 60px rgba(0,0,0,0.6); }
  .card-hover::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0; transition: 0.5s; box-shadow: inset 0 0 20px rgba(16,185,129,0.1); }
  .card-hover:hover::after { opacity: 1; }

  .glass { background: rgba(255,255,255,0.02); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.05); }
  .glass-dark { background: rgba(0,0,0,0.4); backdrop-filter: blur(30px); border: 1px solid rgba(255,255,255,0.03); }

  .shimmer-text { background: linear-gradient(90deg, #fff, #94a3b8, #fff); background-size: 200% auto; -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: shimmer 4s linear infinite; }

  ::-webkit-scrollbar { width:8px; height: 8px; }
  ::-webkit-scrollbar-track { background: #02020a; }
  ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 20px; border: 2px solid #02020a; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(16,185,129,0.4); }

  .blob { position: absolute; filter: blur(100px); border-radius: 50%; z-index: -1; animation: blob-float 15s infinite ease-in-out; opacity: 0.4; }

  /* ── Select & Options Styling ───────────────── */
  select { 
    background-color: #0a0a1a !important; 
    color: #f1f1f7 !important; 
    border: 1px solid rgba(255,255,255,0.1) !important;
    border-radius: 12px !important;
    padding: 12px 16px !important;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='%2310b981' viewBox='0 0 16 16'%3E%3Cpath d='M7.247 11.14 2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 16px center;
    cursor: pointer;
    outline: none;
    transition: 0.3s;
  }
  select:focus { border-color: #10b981 !important; box-shadow: 0 0 0 4px rgba(16,185,129,0.1); }
  option { background-color: #0a0a1a; color: #f1f1f7; padding: 12px; }

  @media (max-width: 768px) {
    .hide-mobile { display: none !important; }
    .full-mobile { width: 100% !important; max-width: 100% !important; margin: 0 !important; }
    main { padding: 20px 16px !important; }
    .header-nav { display: none !important; }
  }
`;

const C = {
    bg: "#02020a",
    surface: "rgba(255,255,255,0.03)",
    border: "rgba(255,255,255,0.06)",
    purple: "#8b5cf6",
    blue: "#3b82f6",
    blueLight: "#60a5fa",
    green: "#10b981",
    emerald: "#059669",
    yellow: "#f59e0b",
    red: "#ef4444",
    text: "#f1f1f7",
    muted: "#94a3b8",
    dimmed: "#64748b",
};

const GRAD = {
    primary: "linear-gradient(135deg, #10b981, #059669)",
    accent: "linear-gradient(90deg, #10b981, #60a5fa)",
    surface: "linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 100%)",
};

const S = {
    card: { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 24, padding: 32, marginBottom: 20 },
    input: { width: "100%", padding: "14px 18px", background: "rgba(0,0,0,0.3)", border: `1px solid ${C.border}`, borderRadius: 14, color: C.text, fontSize: 14, outline: "none", transition: "0.3s" },
    label: { fontSize: 12, color: C.muted, marginBottom: 8, display: "block", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.02em" },
    btn: { padding: "12px 24px", background: GRAD.primary, border: "none", borderRadius: 14, color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 },
    btnSec: { padding: "12px 24px", background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`, borderRadius: 14, color: C.text, fontWeight: 700, fontSize: 14, cursor: "pointer" },
    badge: (status) => ({
        padding: "5px 12px", borderRadius: 10, fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.03em",
        background: status === "NEW" || status === "OPEN" ? "rgba(59,130,246,0.15)" : status === "RESOLVED" || status === "CONVERTED" ? "rgba(16,185,129,0.15)" : "rgba(255,255,255,0.08)",
        color: status === "NEW" || status === "OPEN" ? C.blue : status === "RESOLVED" || status === "CONVERTED" ? C.green : C.muted,
        border: `1px solid ${status === "NEW" || status === "OPEN" ? C.blue : status === "RESOLVED" || status === "CONVERTED" ? C.green : C.border}33`,
    })
};

/* ─── Components ───────────────────────────────────────────────────────────── */
function UserDropdown({ user, logout, onClose }) {
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) onClose();
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [onClose]);

    return (
        <div ref={dropdownRef} className="drop-in glass-dark" style={{ position: "absolute", top: 64, right: 0, width: 260, borderRadius: 24, boxShadow: "0 30px 60px rgba(0,0,0,0.7)", zIndex: 300, overflow: "hidden" }}>
            <div style={{ padding: 24, background: "rgba(255,255,255,0.02)", borderBottom: `1px solid ${C.border}` }}>
                <div style={{ fontWeight: 800, fontSize: 16, color: "#fff" }}>{user.name}</div>
                <div style={{ fontSize: 12, color: C.green, fontWeight: 700, marginTop: 4 }}>{user.email}</div>
            </div>
            <div style={{ padding: 12 }}>
                <button onClick={logout} style={{ width: "100%", padding: "14px 20px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: C.red, borderRadius: 16, fontSize: 14, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }} className="btn-hover">
                    <span>🚪</span> Sign Out
                </button>
            </div>
        </div>
    );
}

/* ─── Login Page ───────────────────────────────────────────────────────────── */
function LoginPage({ onLogin }) {
    const [view, setView] = useState("login"); // "login", "register", "forgot"
    const [email, setEmail] = useState("");
    const [pass, setPass] = useState("");
    const [name, setName] = useState("");
    const [secret, setSecret] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const submit = async () => {
        setLoading(true); setError(""); setSuccess("");
        try {
            if (view === "forgot") {
                const res = await fetch(`${BACKEND}/auth/forgot-password`, {
                    method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email }),
                });
                if (!res.ok) throw new Error("Failed to send reset code");
                setSuccess("If your email is registered, you will receive an OTP.");
                return;
            }

            const endpoint = view === "login" ? "/auth/login-admin" : "/auth/register";
            const payload = view === "login" 
                ? { email, password: pass }
                : { email, password: pass, name, role: "staff", staff_secret: secret };

            const res = await fetch(`${BACKEND}${endpoint}`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Action failed");
            
            if (data.user.role !== "staff" && data.user.role !== "admin") {
                throw new Error("Staff access required.");
            }

            if (view === "register") {
                setSuccess("Account created successfully! Please login.");
                setView("login");
                return;
            }

            localStorage.setItem("staff_token", data.token);
            localStorage.setItem("staff_user", JSON.stringify(data.user));
            onLogin(data.user, data.token);
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    return (
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#02020a", padding: 20, position: "relative", overflow: "hidden" }}>
            {/* Animated Background Blobs */}
            <div className="blob" style={{ width: 600, height: 600, background: "rgba(16,185,129,0.1)", top: "-10%", right: "-10%" }} />
            <div className="blob" style={{ width: 500, height: 500, background: "rgba(59,130,246,0.1)", bottom: "-10%", left: "-10%", animationDelay: "-5s" }} />
            
            <div className="fade-in" style={{ width: "100%", maxWidth: 460, position: "relative", zIndex: 10 }}>
                <div style={{ textAlign: "center", marginBottom: 48 }}>
                    <div style={{ width: 88, height: 88, borderRadius: 30, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 42, margin: "0 auto 24px", boxShadow: "0 20px 50px rgba(16,185,129,0.4)", animation: "float 6s ease-in-out infinite", position: "relative" }}>
                        👨‍💼
                        <div style={{ position: "absolute", inset: -4, borderRadius: 34, border: `2px solid ${C.green}`, opacity: 0.3 }} />
                    </div>
                    <h1 style={{ fontSize: "2.8rem", fontWeight: 900, letterSpacing: "-0.04em", margin: 0, background: GRAD.accent, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Staff Central</h1>
                    <p className="shimmer-text" style={{ fontWeight: 600, marginTop: 12, fontSize: 16 }}>
                        {view === "login" ? "Secure access to staff operations" : view === "register" ? "Onboard new support personnel" : "Recover your access"}
                    </p>
                </div>

                <div className="glass" style={{ borderRadius: 36, padding: "48px 40px", boxShadow: "0 40px 100px rgba(0,0,0,0.6)", background: "rgba(255,255,255,0.02)" }}>
                    <div className="slide-up">
                        {view === "register" && (
                            <div style={{ marginBottom: 24 }}>
                                <label style={S.label}>Full Name</label>
                                <input value={name} onChange={e => setName(e.target.value)} placeholder="Enter full name" style={S.input} />
                            </div>
                        )}
                        
                        <div style={{ marginBottom: 24 }}>
                            <label style={S.label}>Official Email</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="staff@company.com" style={S.input} />
                        </div>

                        {view !== "forgot" && (
                            <div style={{ marginBottom: 24 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                    <label style={{ ...S.label, marginBottom: 0 }}>Password</label>
                                    {view === "login" && (
                                        <button onClick={() => setView("forgot")} style={{ background: "none", border: "none", color: C.green, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Forgot Password?</button>
                                    )}
                                </div>
                                <input type="password" value={pass} onChange={e => setPass(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} placeholder="••••••••" style={S.input} />
                            </div>
                        )}

                        {view === "register" && (
                            <div style={{ marginBottom: 32 }}>
                                <label style={S.label}>Verification Secret</label>
                                <input type="password" value={secret} onChange={e => setSecret(e.target.value)} placeholder="Enter registration secret" style={S.input} />
                            </div>
                        )}

                        {error && (
                            <div style={{ marginBottom: 28, padding: "16px", borderRadius: 16, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: C.red, fontSize: 14, textAlign: "center", fontWeight: 600 }}>
                                ⚠️ {error}
                            </div>
                        )}

                        {success && (
                            <div style={{ marginBottom: 28, padding: "16px", borderRadius: 16, background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", color: C.green, fontSize: 14, textAlign: "center", fontWeight: 600 }}>
                                ✅ {success}
                            </div>
                        )}

                        <button className="btn-hover" onClick={submit} disabled={loading} style={{ ...S.btn, width: "100%", padding: 18, fontSize: 16, background: GRAD.primary, boxShadow: "0 10px 30px rgba(16,185,129,0.3)" }}>
                            {loading ? "Processing..." : view === "login" ? "Secure Login" : view === "register" ? "Create Account" : "Send Reset OTP"}
                        </button>

                        <div style={{ textAlign: "center", marginTop: 32, paddingTop: 24, borderTop: `1px solid ${C.border}` }}>
                            {view === "login" ? (
                                <button onClick={() => { setView("register"); setError(""); setSuccess(""); }} style={{ background: "none", border: "none", color: C.muted, fontWeight: 600, cursor: "pointer", fontSize: 14 }}>
                                    New here? <span style={{ color: C.green, fontWeight: 800 }}>Create staff account</span>
                                </button>
                            ) : (
                                <button onClick={() => { setView("login"); setError(""); setSuccess(""); }} style={{ background: "none", border: "none", color: C.muted, fontWeight: 600, cursor: "pointer", fontSize: 14 }}>
                                    Already registered? <span style={{ color: C.green, fontWeight: 800 }}>Back to login</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
                
                <p style={{ textAlign: "center", marginTop: 32, color: C.dimmed, fontSize: 12, fontWeight: 600, letterSpacing: "0.05em" }}>
                    Customer Portal: <a href="http://localhost:3000" style={{ color: "#a78bfa", textDecoration: "none" }} target="_blank" rel="noreferrer">3000</a> |
                    Engineer Portal: <a href="http://localhost:3001" style={{ color: C.green, textDecoration: "none" }} target="_blank" rel="noreferrer">3001</a> |
                    Admin Portal: <a href="http://localhost:3002" style={{ color: "#f59e0b", textDecoration: "none" }} target="_blank" rel="noreferrer">3002</a>
                </p>
            </div>
        </div>
    );
}

/* ─── Main App ─────────────────────────────────────────────────────────────── */
export default function App() {
    const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("staff_user")); } catch { return null; } });
    const [token, setToken] = useState(() => localStorage.getItem("staff_token") || "");
    const [tab, setTab] = useState("leads");
    const [leads, setLeads] = useState([]);
    const [queries, setQueries] = useState([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [replyingTo, setReplyingTo] = useState(null); // query object
    const [replyText, setReplyText] = useState("");

    const authHeader = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

    const logout = () => { localStorage.removeItem("staff_token"); localStorage.removeItem("staff_user"); setUser(null); };

    const loadLeads = useCallback(async () => {
        if (!token) return;
        try {
            const res = await fetch(`${BACKEND}/staff/leads`, { headers: authHeader });
            if (res.status === 401) {
                localStorage.removeItem("staff_token");
                localStorage.removeItem("staff_user");
                window.location.reload();
                return;
            }
            const data = await res.json();
            setLeads(data.leads || []);
        } catch {}
    }, [authHeader, token]);

    const loadQueries = useCallback(async () => {
        if (!token) return;
        try {
            const res = await fetch(`${BACKEND}/staff/queries`, { headers: authHeader });
            if (res.status === 401) {
                localStorage.removeItem("staff_token");
                localStorage.removeItem("staff_user");
                window.location.reload();
                return;
            }
            const data = await res.json();
            console.log("Staff queries data:", data);
            setQueries(data.queries || []);
        } catch (err) {
            console.error("Failed to load queries:", err);
        }
    }, [authHeader, token]);

    useEffect(() => {
        if (!token) return;
        if (tab === "leads") loadLeads();
        if (tab === "queries") loadQueries();
        
        const id = setInterval(() => {
            if (tab === "leads") loadLeads();
            if (tab === "queries") loadQueries();
        }, 10000); // Poll every 10s for better responsiveness
        
        return () => clearInterval(id);
    }, [tab, token, loadLeads, loadQueries]);

    const [processingId, setProcessingId] = useState(null);

    const updateLeadStatus = async (id, status) => {
        setProcessingId(id);
        try {
            const res = await fetch(`${BACKEND}/staff/leads/${id}/status?status=${status}`, { 
                method: "POST", 
                headers: authHeader 
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Failed to update status");
            await loadLeads();
        } catch (e) {
            alert("Error: " + e.message);
        } finally {
            setProcessingId(null);
        }
    };

    const submitReply = async () => {
        if (!replyText.trim() || !replyingTo) return;
        try {
            const res = await fetch(`${BACKEND}/staff/queries/${replyingTo.id}/reply?reply=${encodeURIComponent(replyText)}`, { method: "POST", headers: authHeader });
            if (res.ok) {
                setReplyingTo(null); 
                setReplyText(""); 
                loadQueries();
            } else {
                const data = await res.json();
                alert("Error: " + (data.detail || "Failed to send reply"));
            }
        } catch (e) {
            alert("Error: " + e.message);
        }
    };

    const closeQuery = async (id) => {
        if (!window.confirm("Are you sure you want to resolve and close this ticket?")) return;
        try {
            await fetch(`${BACKEND}/staff/queries/${id}/close`, { method: "POST", headers: authHeader });
            loadQueries();
        } catch {}
    };

    if (!user) return <LoginPage onLogin={(u, t) => { setUser(u); setToken(t); }} />;

    return (
        <div style={{ minHeight: "100vh", background: "#02020a", color: C.text }}>
            <style>{GLOBAL_CSS}</style>
            
            <header style={{ height: 80, padding: "0 40px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(2,2,10,0.8)", borderBottom: `1px solid ${C.border}`, backdropFilter: "blur(24px)", position: "sticky", top: 0, zIndex: 100 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 16, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, boxShadow: "0 10px 30px rgba(16,185,129,0.3)" }}>👨‍💼</div>
                    <div className="hide-mobile">
                        <div style={{ fontWeight: 900, fontSize: "1.2rem", letterSpacing: "-0.02em", color: "#fff" }}>Staff Central</div>
                        <div style={{ fontSize: 11, color: C.green, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em" }}>Customer Operations</div>
                    </div>
                </div>

                <nav className="header-nav" style={{ display: "flex", gap: 8, background: "rgba(255,255,255,0.02)", padding: 6, borderRadius: 18, border: `1px solid ${C.border}` }}>
                    {[
                        { id: "leads", label: "Leads", icon: "🚀" },
                        { id: "queries", label: "Support Tickets", icon: "📬" }
                    ].map(t => (
                        <button key={t.id} onClick={() => setTab(t.id)} style={{
                            padding: "10px 24px", borderRadius: 14, border: "none", fontSize: 14, fontWeight: 800, cursor: "pointer", transition: "0.3s",
                            background: tab === t.id ? GRAD.primary : "transparent",
                            color: tab === t.id ? "#fff" : C.muted,
                            display: "flex", alignItems: "center", gap: 8
                        }}>
                            <span>{t.icon}</span> {t.label}
                        </button>
                    ))}
                </nav>

                <div style={{ position: "relative" }}>
                    <div onClick={() => setIsDropdownOpen(!isDropdownOpen)} style={{ display: "flex", alignItems: "center", gap: 16, cursor: "pointer", padding: "8px 12px", borderRadius: 18, transition: "0.2s" }} className="btn-hover-subtle">
                        <div style={{ textAlign: "right" }} className="hide-mobile">
                            <div style={{ fontSize: 14, fontWeight: 800, color: "#fff" }}>{user.name}</div>
                            <div style={{ fontSize: 11, color: C.dimmed, fontWeight: 700 }}>Senior Specialist</div>
                        </div>
                        <div style={{ width: 44, height: 44, borderRadius: 16, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 16, color: "#fff", border: `2px solid ${isDropdownOpen ? C.green : "transparent"}`, transition: "0.3s", boxShadow: "0 8px 20px rgba(0,0,0,0.3)" }}>{user.name?.[0]}</div>
                    </div>
                    {isDropdownOpen && <UserDropdown user={user} logout={logout} onClose={() => setIsDropdownOpen(false)} />}
                </div>
            </header>

            <main style={{ maxWidth: 1400, margin: "0 auto", padding: "60px 40px" }}>
                {tab === "leads" && (
                    <div className="fade-in">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 48 }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: "2.4rem", fontWeight: 900, letterSpacing: "-0.03em" }}>Revenue Opportunities</h2>
                                <p style={{ margin: "8px 0 0", color: C.muted, fontSize: 16, fontWeight: 500 }}>High-intent customers awaiting package assignments.</p>
                            </div>
                            <div style={{ display: "flex", gap: 16 }}>
                                <div style={{ background: "rgba(16,185,129,0.05)", padding: "12px 24px", borderRadius: 20, border: `1px solid ${C.green}22`, textAlign: "center" }}>
                                    <div style={{ fontSize: 11, color: C.green, fontWeight: 800, textTransform: "uppercase", marginBottom: 4 }}>Total Leads</div>
                                    <div style={{ fontSize: 24, fontWeight: 900, color: "#fff" }}>{leads.length}</div>
                                </div>
                            </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(400px, 1fr))", gap: 32 }}>
                            {leads.length === 0 ? (
                                <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "120px 40px", background: "rgba(255,255,255,0.01)", borderRadius: 40, border: `2px dashed ${C.border}` }}>
                                    <div style={{ fontSize: 64, marginBottom: 24, animation: "float 4s ease-in-out infinite" }}>⚡</div>
                                    <h3 style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0 0 12px" }}>Peak Performance</h3>
                                    <p style={{ color: C.muted, fontSize: 16, maxWidth: 400, margin: "0 auto" }}>All leads have been processed. Great job staying ahead of the queue!</p>
                                </div>
                            ) : leads.map(l => (
                                <div key={l.id} className="card-hover glass" style={{ ...S.card, marginBottom: 0, padding: 36, borderRadius: 32, position: "relative", overflow: "hidden" }}>
                                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6, background: l.status === "NEW" ? C.blue : C.green }} />
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
                                        <span style={S.badge(l.status)}>{l.status}</span>
                                        <div style={{ fontSize: 12, color: C.dimmed, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                                            🕒 {new Date(l.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </div>
                                    </div>
                                    
                                    <div style={{ display: "flex", gap: 20, marginBottom: 28 }}>
                                        <div style={{ width: 64, height: 64, borderRadius: 20, background: "rgba(255,255,255,0.03)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, border: `1px solid ${C.border}` }}>👤</div>
                                        <div>
                                            <div style={{ fontWeight: 900, fontSize: 22, color: "#fff", letterSpacing: "-0.01em" }}>{l.customer_name}</div>
                                            <div style={{ fontSize: 14, color: C.muted, marginTop: 4, display: "flex", alignItems: "center", gap: 10 }}>
                                                <span>📧 {l.customer_email}</span>
                                                <span style={{ color: C.green }}>📞 {l.customer_phone}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ padding: "24px", background: "rgba(0,0,0,0.2)", borderRadius: 24, marginBottom: 32, border: `1px solid ${C.border}` }}>
                                        <div style={{ fontSize: 11, color: C.dimmed, textTransform: "uppercase", fontWeight: 800, marginBottom: 12, letterSpacing: "0.06em" }}>Engagement Target</div>
                                        <div style={{ fontSize: 18, fontWeight: 900, color: C.text }}>{l.package_name || "Enterprise Strategy"}</div>
                                        <div style={{ height: 1, background: C.border, margin: "16px 0" }} />
                                        <div style={{ fontSize: 14, color: C.muted, display: "flex", flexDirection: "column", gap: 8 }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                <span style={{ color: C.green }}>✓</span> Project: <span style={{ color: C.text, fontWeight: 700 }}>{l.project_title}</span>
                                            </div>
                                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <span style={{ color: C.blue }}>🌐</span> Domain: <span style={{ color: C.text, fontWeight: 700 }}>{l.project_domain}</span>
                                    </div>
                                    {l.project_description && (
                                        <div style={{ fontSize: "0.85rem", color: C.textDim, marginTop: 4, fontStyle: "italic" }}>
                                            "{l.project_description.length > 100 ? l.project_description.substring(0, 100) + "..." : l.project_description}"
                                        </div>
                                    )}
                                            <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 4 }}>
                                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                    <span style={{ color: C.yellow }}>💰</span> Budget: <span style={{ color: C.text, fontWeight: 700 }}>₹{Number(l.estimated_budget).toFixed(2)}L</span>
                                                </div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                    <span style={{ color: C.blueLight || "#60a5fa" }}>⏱️</span> Timeline: <span style={{ color: C.text, fontWeight: 700 }}>{l.estimated_duration_weeks}w</span>
                                                </div>
                                            </div>
                                            {l.team_lead && (
                                                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, padding: "8px 12px", background: "rgba(59,130,246,0.1)", borderRadius: 10 }}>
                                                    <span style={{ color: C.blue }}>👨‍💻</span> Team Lead: <span style={{ color: "#fff", fontWeight: 800 }}>{l.team_lead}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", gap: 16 }}>
                                        {l.status === "NEW" && (
                                            <button onClick={() => updateLeadStatus(l.id, "CONTACTED")} disabled={processingId === l.id} className="btn-hover" style={{ ...S.btnSec, flex: 1, padding: 16 }}>
                                                {processingId === l.id ? "..." : "Mark Contacted"}
                                            </button>
                                        )}
                                        {l.status !== "RESOLVED" ? (
                                            <button onClick={() => updateLeadStatus(l.id, "RESOLVED")} disabled={processingId === l.id} className="btn-hover" style={{ ...S.btn, flex: 1, padding: 16 }}>
                                                {processingId === l.id ? "Processing..." : "Finalize Lead"}
                                            </button>
                                        ) : (
                                            <div style={{ flex: 1, padding: "14px 16px", background: "rgba(16,185,129,0.12)", border: `1px solid ${C.green}44`, borderRadius: 16, color: C.green, textAlign: "center", fontWeight: 800, fontSize: 14 }}>
                                                ✅ Lead Finalized
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {tab === "queries" && (
                    <div className="fade-in">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 48 }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: "2.4rem", fontWeight: 900, letterSpacing: "-0.03em" }}>Support Tickets</h2>
                                <p style={{ margin: "8px 0 0", color: C.muted, fontSize: 16, fontWeight: 500 }}>Technical queries and critical system support.</p>
                            </div>
                            <div style={{ background: "rgba(59,130,246,0.1)", padding: "12px 24px", borderRadius: 20, border: `1px solid ${C.blue}22`, color: C.blue, fontSize: 14, fontWeight: 800 }}>
                                {queries.filter(q => q.status === "OPEN").length} Active Tickets
                            </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                            {console.log("Rendering queries:", queries)}
                            {queries.length === 0 ? (
                                <div style={{ textAlign: "center", padding: "120px 40px", background: "rgba(255,255,255,0.01)", borderRadius: 40, border: `2px dashed ${C.border}` }}>
                                    <div style={{ fontSize: 64, marginBottom: 24 }}>🛡️</div>
                                    <h3 style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0 0 12px" }}>System Stable</h3>
                                    <p style={{ color: C.muted, fontSize: 16, maxWidth: 400, margin: "0 auto" }}>No active support tickets found. Your customers are satisfied!</p>
                                </div>
                            ) : queries.map(q => (
                                <div key={q.id} className="card-hover glass" style={{ ...S.card, padding: 40, borderRadius: 36, borderLeft: `8px solid ${q.status === "OPEN" ? C.blue : C.green}` }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                                                <span style={S.badge(q.status)}>{q.status}</span>
                                                <span style={{ fontSize: 11, fontWeight: 900, color: q.priority === "HIGH" || q.priority === "URGENT" ? C.red : C.yellow, background: "rgba(255,255,255,0.03)", padding: "6px 12px", borderRadius: 10, border: `1px solid ${q.priority === "HIGH" || q.priority === "URGENT" ? C.red : C.yellow}33` }}>
                                                    {q.priority} PRIORITY
                                                </span>
                                            </div>
                                            <div style={{ fontWeight: 900, fontSize: "1.6rem", letterSpacing: "-0.02em", color: "#fff" }}>{q.subject}</div>
                                        </div>
                                        <div style={{ textAlign: "right" }}>
                                            <div style={{ fontSize: 12, color: C.dimmed, fontWeight: 700 }}>Ticket ID: #{q.id.toString().padStart(4, '0')}</div>
                                            <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>{new Date(q.created_at).toLocaleString()}</div>
                                        </div>
                                    </div>

                                    <div style={{ fontSize: 16, color: C.text, lineHeight: 1.8, marginBottom: 32, background: "rgba(0,0,0,0.2)", padding: 28, borderRadius: 24, border: `1px solid ${C.border}`, position: "relative" }}>
                                        <div style={{ position: "absolute", top: -12, left: 24, background: "#111", padding: "2px 10px", borderRadius: 8, fontSize: 10, fontWeight: 800, color: C.dimmed, textTransform: "uppercase" }}>Conversation Thread</div>
                                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                                            {q.messages?.map((m, idx) => (
                                                <div key={idx} style={{ 
                                                    alignSelf: m.sender_role === "customer" ? "flex-start" : "flex-end",
                                                    maxWidth: "85%",
                                                    background: m.sender_role === "customer" ? "rgba(255,255,255,0.03)" : "rgba(16,185,129,0.1)",
                                                    padding: "12px 16px",
                                                    borderRadius: 16,
                                                    border: `1px solid ${m.sender_role === "customer" ? C.border : "rgba(16,185,129,0.2)"}`
                                                }}>
                                                    <div style={{ fontSize: 10, fontWeight: 800, color: m.sender_role === "customer" ? C.blue : C.green, marginBottom: 4, textTransform: "uppercase" }}>
                                                        {m.sender_role === "customer" ? q.customer_name : "You (Staff)"}
                                                    </div>
                                                    <div style={{ fontSize: 14 }}>{m.message}</div>
                                                    <div style={{ fontSize: 9, color: C.dimmed, marginTop: 6, textAlign: "right" }}>{new Date(m.created_at).toLocaleString()}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                            <div style={{ width: 44, height: 44, borderRadius: 12, background: GRAD.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900, color: "#fff", boxShadow: "0 5px 15px rgba(0,0,0,0.3)" }}>{q.customer_name?.[0]}</div>
                                            <div>
                                                <div style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>{q.customer_name}</div>
                                                <div style={{ fontSize: 12, color: C.green, fontWeight: 700 }}>📞 {q.customer_phone}</div>
                                            </div>
                                        </div>
                                        
                                        <div style={{ display: "flex", gap: 12 }}>
                                            {q.status !== "CLOSED" && (
                                                <>
                                                    <button onClick={() => closeQuery(q.id)} className="btn-hover" style={{ ...S.btnSec, padding: "14px 24px", color: C.red, borderColor: "rgba(239,68,68,0.2)" }}>
                                                        Resolve & Close
                                                    </button>
                                                    <button onClick={() => setReplyingTo(q)} className="btn-hover" style={{ ...S.btn, padding: "14px 32px" }}>
                                                        <span>✍️</span> Reply to Customer
                                                    </button>
                                                </>
                                            )}
                                            {q.status === "CLOSED" && (
                                                <div style={{ padding: "12px 24px", background: "rgba(16,185,129,0.08)", borderRadius: 16, border: `1px solid ${C.green}33`, display: "flex", alignItems: "center", gap: 12 }}>
                                                    <span style={{ fontSize: 18 }}>✅</span>
                                                    <div style={{ fontSize: 11, color: C.green, fontWeight: 900, textTransform: "uppercase" }}>Ticket Resolved & Closed</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>

            <style>{`
                .btn-hover-subtle:hover { background: rgba(255,255,255,0.05) !important; }
                input:focus { border-color: ${C.green}88 !important; background: rgba(0,0,0,0.4) !important; box-shadow: 0 0 0 4px ${C.green}11; }
            `}</style>

            {replyingTo && (
                <div className="fade-in" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.9)", backdropFilter: "blur(15px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
                    <div className="drop-in glass-dark" style={{ width: "100%", maxWidth: 600, padding: 48, borderRadius: 40, border: `1px solid ${C.border}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                            <div>
                                <h3 style={{ margin: 0, fontSize: "2rem", fontWeight: 900, letterSpacing: "-0.02em" }}>Resolve Ticket</h3>
                                <p style={{ color: C.muted, fontSize: 15, marginTop: 4 }}>Provide a clear and professional resolution.</p>
                            </div>
                            <button onClick={() => { setReplyingTo(null); setReplyText(""); }} style={{ width: 44, height: 44, borderRadius: 14, border: "none", background: "rgba(255,255,255,0.05)", color: C.text, fontSize: 20, cursor: "pointer" }}>✕</button>
                        </div>

                        <div style={{ fontSize: 14, color: C.muted, marginBottom: 32, padding: 24, background: "rgba(255,255,255,0.02)", borderRadius: 24, border: `1px solid ${C.border}` }}>
                            <div style={{ marginBottom: 8, display: "flex", gap: 10 }}>
                                <span style={{ fontWeight: 800, color: C.dimmed, width: 80 }}>Subject:</span>
                                <span style={{ color: "#fff", fontWeight: 600 }}>{replyingTo.subject}</span>
                            </div>
                            <div style={{ display: "flex", gap: 10 }}>
                                <span style={{ fontWeight: 800, color: C.dimmed, width: 80 }}>Customer:</span>
                                <span style={{ color: "#fff", fontWeight: 600 }}>{replyingTo.customer_name}</span>
                            </div>
                        </div>

                        <label style={S.label}>Resolution Message</label>
                        <textarea value={replyText} onChange={e => setReplyText(e.target.value)} style={{ ...S.input, height: 200, resize: "none", marginBottom: 40, padding: 24, fontSize: 16, lineHeight: 1.6 }} placeholder="Type your response here..." />
                        
                        <div style={{ display: "flex", gap: 16 }}>
                            <button onClick={() => { setReplyingTo(null); setReplyText(""); }} style={{ ...S.btnSec, flex: 1, padding: 18, fontSize: 16 }}>Discard Draft</button>
                            <button onClick={submitReply} style={{ ...S.btn, flex: 1.5, padding: 18, fontSize: 16 }}>
                                <span>🚀</span> Send Resolution
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

