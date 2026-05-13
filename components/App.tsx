"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import {
  Lock, Key, Sparkles, BarChart3, Sun, Moon,
  Eye, EyeOff, Copy, Pencil, Trash2, Check, X,
  RefreshCw, Star, Search, Download, Upload,
  Keyboard, Shield, AlertTriangle, History,
} from "lucide-react";
import TwoFASettings from "./TwoFASettings";

// ── Types ─────────────────────────────────────────────────────────────────────

interface HealthInfo { score: number; label: string; color: string; warnings: string[] }

interface Entry {
  id: string;
  title: string;
  username: string;
  password: string;
  url?: string;
  notes?: string;
  category: string;
  favorite: boolean;
  lastUsed?: string;
  createdAt: string;
  updatedAt: string;
  health?: HealthInfo;
  breached?: boolean;
}

type Tab       = "vault" | "generator" | "dashboard" | "audit" | "health";
type ModalMode = "add" | "edit" | "view" | "2fa" | "shortcuts" | "bulk" | "import" | null;
type Theme     = "light" | "dark";

const CATEGORIES = ["All", "Social", "Work", "Finance", "Shopping", "Other"];

const SHORTCUT_LIST = [
  { key: "n", ctrlKey: true,  description: "New password"    },
  { key: "k", ctrlKey: true,  description: "Focus search"    },
  { key: "?", ctrlKey: true,  description: "Show shortcuts"  },
  { key: "Escape", ctrlKey: false, description: "Close modal" },
];

// ── Toast ─────────────────────────────────────────────────────────────────────

let _tid = 0;
interface ToastItem { id: number; msg: string; ok: boolean }

function useToast() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((msg: string, ok = true) => {
    const id = ++_tid;
    setItems(p => [...p, { id, msg, ok }]);
    setTimeout(() => setItems(p => p.filter(x => x.id !== id)), 2400);
  }, []);
  return { items, push };
}

// ── Password strength ─────────────────────────────────────────────────────────

function pwStrength(pw: string): HealthInfo {
  let score = 0;
  if (pw.length >= 8)          score += 20;
  if (pw.length >= 14)         score += 20;
  if (/[A-Z]/.test(pw))        score += 20;
  if (/[0-9]/.test(pw))        score += 20;
  if (/[^A-Za-z0-9]/.test(pw)) score += 20;
  const label = score >= 80 ? "Strong" : score >= 60 ? "Good" : score >= 40 ? "Fair" : score >= 20 ? "Weak" : "Very Weak";
  const color = score >= 80 ? "#22c55e" : score >= 60 ? "#6366f1" : score >= 40 ? "#eab308" : score >= 20 ? "#f97316" : "#ef4444";
  return { score, label, color, warnings: [] };
}

// ── Passphrase generator ──────────────────────────────────────────────────────

const WORDS = ["apple","brave","cloud","dance","eagle","flame","grace","happy","ivory","jumpy",
  "lemon","magic","noble","ocean","piano","quest","river","sunny","tiger","ultra",
  "vivid","wheat","xenon","yacht","zebra","amber","blaze","coral","delta","frost"];

function generatePassphrase(wordCount = 4): string {
  const picked = Array.from({ length: wordCount }, () => WORDS[Math.floor(Math.random() * WORDS.length)]);
  return [...picked, Math.floor(Math.random() * 90 + 10)].join("-");
}

// ── Theme hook — persists to localStorage ─────────────────────────────────────

function useTheme() {
  // Initialise synchronously from localStorage so there's no flash.
  // Falls back to "light" if nothing is stored (new default).
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return (localStorage.getItem("theme") as Theme) ?? "light";
  });

  // Apply to <html> and save whenever theme changes
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggle = useCallback(() => {
    setThemeState(t => t === "light" ? "dark" : "light");
  }, []);

  return { theme, toggle };
}

// ── Modal ─────────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button type="button" className="btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Entry Form ────────────────────────────────────────────────────────────────

function EntryForm({ initial, onSave, onCancel }: {
  initial?: Partial<Entry>;
  onSave: (d: Partial<Entry>) => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState({
    title:    initial?.title    ?? "",
    username: initial?.username ?? "",
    password: initial?.password ?? "",
    url:      initial?.url      ?? "",
    notes:    initial?.notes    ?? "",
    category: initial?.category ?? "Other",
  });
  const [showPw, setShowPw] = useState(false);
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF(p => ({ ...p, [k]: e.target.value }));
  const valid = f.title.trim() && f.username.trim() && f.password.trim();
  const s = pwStrength(f.password);

  return (
    <div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Title *</label>
          <input className="form-input" value={f.title} onChange={upd("title")} placeholder="e.g. GitHub" autoFocus />
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select className="form-input" value={f.category} onChange={upd("category")}>
            {CATEGORIES.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Username / Email *</label>
        <input className="form-input" value={f.username} onChange={upd("username")} placeholder="you@example.com" />
      </div>
      <div className="form-group">
        <label className="form-label">Password *</label>
        <div style={{ position: "relative" }}>
          <input className="form-input" type={showPw ? "text" : "password"}
            value={f.password} onChange={upd("password")} placeholder="Enter or generate"
            style={{ paddingRight: 52 }} />
          <button type="button" onClick={() => setShowPw(v => !v)}
            style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 12 }}>
            {showPw ? "Hide" : "Show"}
          </button>
        </div>
        {f.password && (
          <div style={{ marginTop: 6 }}>
            <div style={{ height: 4, background: "var(--border)", borderRadius: 2, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${s.score}%`, background: s.color, borderRadius: 2 }} />
            </div>
            <div style={{ fontSize: 11, color: s.color, marginTop: 3 }}>{s.label}</div>
          </div>
        )}
        <button type="button" className="btn btn-ghost" style={{ marginTop: 8, fontSize: 13 }}
          onClick={() => setF(p => ({ ...p, password: generatePassphrase(4) }))}>
          <Sparkles size={14} /> Generate passphrase
        </button>
      </div>
      <div className="form-group">
        <label className="form-label">Website URL</label>
        <input className="form-input" value={f.url} onChange={upd("url")} placeholder="https://example.com" />
      </div>
      <div className="form-group">
        <label className="form-label">Notes</label>
        <input className="form-input" value={f.notes} onChange={upd("notes")} placeholder="Optional…" />
      </div>
      <div className="form-footer">
        <button type="button" className="btn btn-ghost" onClick={onCancel}><X size={14} /> Cancel</button>
        <button type="button" className="btn btn-primary" style={{ opacity: valid ? 1 : 0.45 }}
          onClick={() => { if (valid) onSave(f); }}>
          <Check size={14} /> Save
        </button>
      </div>
    </div>
  );
}

// ── Generator Panel ───────────────────────────────────────────────────────────

function GeneratorPanel({ onToast }: { onToast: (m: string) => void }) {
  const [pw, setPw]         = useState("");
  const [copied, setCopied] = useState(false);
  const ready               = useRef(false);
  const gen = useCallback(() => setPw(generatePassphrase(4)), []);
  useEffect(() => { if (!ready.current) { ready.current = true; gen(); } }, []); // eslint-disable-line

  const copy = async () => {
    if (!pw) return;
    await navigator.clipboard.writeText(pw);
    setCopied(true); onToast("Password copied!");
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div style={{ maxWidth: 540 }}>
      <div className="section-header">
        <div><div className="section-title">Passphrase Generator</div><div className="section-sub">Create a memorable strong passphrase</div></div>
      </div>
      <div className="card" style={{ padding: 24 }}>
        <div className="generator-output">
          <span style={{ flex: 1, fontFamily: "monospace", wordBreak: "break-all" }}>{pw || "—"}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="btn-icon" onClick={copy} title="Copy">
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
            <button type="button" className="btn-icon" onClick={gen} title="Regenerate"><RefreshCw size={16} /></button>
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-primary" onClick={gen}><RefreshCw size={14} /> Generate</button>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard Panel ───────────────────────────────────────────────────────────

function DashboardPanel({ entries }: { entries: Entry[] }) {
  const total  = entries.length;
  const weak   = entries.filter(e => (e.health?.score ?? pwStrength(e.password).score) < 40).length;
  const strong = entries.filter(e => (e.health?.score ?? pwStrength(e.password).score) >= 80).length;

  return (
    <div>
      <div className="section-header">
        <div><div className="section-title">Dashboard</div><div className="section-sub">Security overview of your vault</div></div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card"><div className="stat-label">Total passwords</div><div className="stat-value">{total}</div></div>
        <div className="card stat-card"><div className="stat-label">Strong</div><div className={`stat-value ${strong === total && total > 0 ? "green" : "yellow"}`}>{strong}</div></div>
        <div className="card stat-card"><div className="stat-label">Weak / at-risk</div><div className={`stat-value ${weak > 0 ? "red" : "green"}`}>{weak}</div></div>
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>By Category</div>
      <div className="entry-list">
        {CATEGORIES.filter(c => c !== "All").map(c => (
          <div key={c} className="card entry-card">
            <div className="entry-icon">{c[0]}</div>
            <div className="entry-info">
              <div className="entry-title">{c}</div>
              <div className="entry-meta">{entries.filter(e => e.category === c).length} entries</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Health Panel ──────────────────────────────────────────────────────────────

function HealthPanel({ entries }: { entries: Entry[] }) {
  const scored = entries.map(e => ({ ...e, s: e.health ?? pwStrength(e.password) }));
  return (
    <div>
      <div className="section-header">
        <div><div className="section-title">Password Health</div><div className="section-sub">Analysis of your vault security</div></div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card"><div className="stat-label">Strong (80+)</div><div className="stat-value green">{scored.filter(e => e.s.score >= 80).length}</div></div>
        <div className="card stat-card"><div className="stat-label">Fair (40–79)</div><div className="stat-value yellow">{scored.filter(e => e.s.score >= 40 && e.s.score < 80).length}</div></div>
        <div className="card stat-card"><div className="stat-label">Weak (&lt;40)</div><div className="stat-value red">{scored.filter(e => e.s.score < 40).length}</div></div>
      </div>
      <div className="entry-list" style={{ marginTop: 16 }}>
        {scored.map(entry => (
          <div key={entry.id} className="card entry-card">
            <div className="entry-icon">{entry.title[0].toUpperCase()}</div>
            <div className="entry-info">
              <div className="entry-title">{entry.title}</div>
              <div className="entry-meta">{entry.username}</div>
            </div>
            <div style={{ fontSize: 11, color: entry.s.color, background: `${entry.s.color}22`, padding: "2px 8px", borderRadius: 99 }}>
              {entry.s.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Audit Panel ───────────────────────────────────────────────────────────────

function AuditPanel() {
  const [logs, setLogs]       = useState<{ action: string; details: unknown; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/audit")
      .then(r => r.json())
      .then(data => { setLogs(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="section-header">
        <div><div className="section-title">Audit Log</div><div className="section-sub">Recent activity in your account</div></div>
      </div>
      {loading ? (
        <div className="entry-list">{[1,2,3].map(i => <div key={i} className="card entry-card" style={{ height: 56, opacity: 0.4 }} />)}</div>
      ) : logs.length === 0 ? (
        <div className="empty-state"><History size={48} /><h3>No activity yet</h3></div>
      ) : (
        <div className="entry-list">
          {logs.map((log, i) => (
            <div key={i} className="card entry-card">
              <div className="entry-info">
                <div className="entry-title" style={{ fontSize: 13 }}>{log.action}</div>
                <div className="entry-meta">{log.details ? JSON.stringify(log.details) : "—"}</div>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                {new Date(log.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────

export default function App() {
  const { data: session }              = useSession();
  const { theme, toggle: toggleTheme } = useTheme();
  const [entries, setEntries]          = useState<Entry[]>([]);
  const [tab, setTab]                  = useState<Tab>("vault");
  const [search, setSearch]            = useState("");
  const [cat, setCat]                  = useState("All");
  const [modal, setModal]              = useState<ModalMode>(null);
  const [selected, setSelected]        = useState<Entry | null>(null);
  const [revealed, setRevealed]        = useState<Set<string>>(new Set());
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedIds, setSelectedIds]  = useState<Set<string>>(new Set());
  const [loading, setLoading]          = useState(true);
  const { items: toasts, push: toast } = useToast();

  // Keyboard shortcuts
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "n") { e.preventDefault(); setModal("add"); }
      if (e.ctrlKey && e.key === "k") { e.preventDefault(); document.querySelector<HTMLInputElement>(".search-input")?.focus(); }
      if (e.ctrlKey && e.key === "?") { e.preventDefault(); setModal("shortcuts"); }
      if (e.key === "Escape")         { setModal(null); setSelectedIds(new Set()); }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/passwords");
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setEntries(await r.json());
    } catch (e) {
      console.error("Failed to load passwords:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (session) load(); }, [session, load]);

  const filtered = entries.filter(e => {
    const mc = cat === "All" || e.category === cat;
    const mf = !favoritesOnly || e.favorite;
    const ms = !search
      || e.title.toLowerCase().includes(search.toLowerCase())
      || e.username.toLowerCase().includes(search.toLowerCase());
    return mc && mf && ms;
  });

  const copy         = async (text: string, label: string) => { await navigator.clipboard.writeText(text); toast(`${label} copied!`); };
  const toggleReveal = (id: string) => setRevealed(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleSelect = (id: string) => setSelectedIds(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const handleAdd = async (data: Partial<Entry>) => {
    const r = await fetch("/api/passwords", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (r.ok) { await load(); setModal(null); toast("Password added!"); }
    else toast("Failed to add", false);
  };

  const handleEdit = async (data: Partial<Entry>) => {
    if (!selected) return;
    const r = await fetch(`/api/passwords/${selected.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (r.ok) { await load(); setModal(null); toast("Password updated!"); }
    else toast("Failed to update", false);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    const r = await fetch(`/api/passwords/${id}`, { method: "DELETE" });
    if (r.ok) { await load(); setModal(null); toast("Deleted!"); }
  };

  const handleBulkAction = async (action: string, category?: string) => {
    if (selectedIds.size === 0) return;
    const r = await fetch("/api/vault", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ entryIds: Array.from(selectedIds), action, category }) });
    if (r.ok) { await load(); setSelectedIds(new Set()); setModal(null); toast("Done!"); }
  };

  return (
    <>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-logo"><Lock size={20} /> Vault</div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <button type="button" onClick={toggleTheme} className="btn-icon" title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button type="button" onClick={() => setModal("2fa")} className="btn-icon" title="2FA Settings">
              <Shield size={18} />
            </button>
            {session?.user?.email && (
              <span style={{ fontSize: 11, color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {session.user.email}
              </span>
            )}
          </div>

          <button type="button" onClick={() => signOut()} className="btn btn-ghost" style={{ marginBottom: 16, fontSize: 12 }}>
            Logout
          </button>

          <nav>
            <div className="sidebar-section-label" style={{ marginBottom: 8 }}>Navigation</div>
            <div className="sidebar-nav">
              {([
                { id: "vault",     label: "Password Vault", icon: <Key size={16} />      },
                { id: "generator", label: "Generator",      icon: <Sparkles size={16} /> },
                { id: "dashboard", label: "Dashboard",      icon: <BarChart3 size={16} />},
                { id: "health",    label: "Health Report",  icon: <Shield size={16} />   },
                { id: "audit",     label: "Audit Log",      icon: <History size={16} />  },
              ] as { id: Tab; label: string; icon: React.ReactNode }[]).map(t => (
                <button key={t.id} type="button"
                  className={`sidebar-nav-item${tab === t.id ? " active" : ""}`}
                  onClick={() => setTab(t.id)}>
                  {t.icon} {t.label}
                </button>
              ))}
            </div>
          </nav>

          {tab === "vault" && (
            <nav>
              <div className="sidebar-section-label" style={{ marginBottom: 8 }}>Categories</div>
              <div className="sidebar-nav">
                {CATEGORIES.map(c => (
                  <button key={c} type="button"
                    className={`sidebar-nav-item${cat === c ? " active" : ""}`}
                    onClick={() => setCat(c)}>
                    {c}
                    <span className="sidebar-count">{c === "All" ? entries.length : entries.filter(e => e.category === c).length}</span>
                  </button>
                ))}
                <button type="button"
                  className={`sidebar-nav-item${favoritesOnly ? " active" : ""}`}
                  onClick={() => setFavoritesOnly(f => !f)}>
                  <Star size={16} /> Favorites
                  <span className="sidebar-count">{entries.filter(e => e.favorite).length}</span>
                </button>
              </div>
            </nav>
          )}
        </aside>

        <div className="main">
          <div className="topbar">
            <div className="search-wrap">
              <Search size={16} />
              <input className="search-input" placeholder="Search passwords…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {selectedIds.size > 0 && (
                <button type="button" className="btn btn-ghost" onClick={() => setModal("bulk")}>Bulk ({selectedIds.size})</button>
              )}
              <button type="button" className="btn btn-ghost" onClick={() => setModal("import")}><Upload size={16} /> Import</button>
              <button type="button" className="btn btn-ghost" onClick={() => window.location.href = "/api/export"}><Download size={16} /> Export</button>
              <button type="button" className="btn btn-ghost" onClick={() => setModal("shortcuts")}><Keyboard size={16} /></button>
              {tab === "vault" && (
                <button type="button" className="btn btn-primary" onClick={() => setModal("add")}>+ Add Password</button>
              )}
            </div>
          </div>

          <div className="content">
            {tab === "vault" && (
              <>
                <div className="section-header">
                  <div>
                    <div className="section-title">{cat === "All" ? "All Passwords" : cat}{favoritesOnly ? " ★" : ""}</div>
                    <div className="section-sub">{filtered.length} {filtered.length === 1 ? "entry" : "entries"}</div>
                  </div>
                </div>

                {loading ? (
                  <div className="entry-list">
                    {[1,2,3].map(i => <div key={i} className="card entry-card" style={{ height: 64, opacity: 0.3 }} />)}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="empty-state">
                    <Key size={48} />
                    <h3>No passwords yet</h3>
                    <p>Click &ldquo;Add Password&rdquo; to get started.</p>
                  </div>
                ) : (
                  <div className="entry-list">
                    {filtered.map(entry => {
                      const isRevealed = revealed.has(entry.id);
                      const s = entry.health ?? pwStrength(entry.password);
                      return (
                        <div key={entry.id} className="card entry-card"
                          style={{ cursor: "pointer", opacity: selectedIds.has(entry.id) ? 0.6 : 1 }}
                          onClick={() => { setSelected(entry); setModal("view"); }}>
                          <input type="checkbox" checked={selectedIds.has(entry.id)}
                            onChange={() => toggleSelect(entry.id)}
                            onClick={e => e.stopPropagation()}
                            style={{ marginRight: 8, cursor: "pointer" }} />
                          <div className="entry-icon">{entry.title[0].toUpperCase()}</div>
                          <div className="entry-info">
                            <div className="entry-title">
                              {entry.favorite && <Star size={12} fill="gold" color="gold" style={{ display: "inline", marginRight: 4 }} />}
                              {entry.title}
                            </div>
                            <div className="entry-meta">{entry.username}</div>
                            {isRevealed && <div className="entry-meta" style={{ fontFamily: "monospace", marginTop: 4 }}>{entry.password}</div>}
                          </div>
                          {entry.breached && <AlertTriangle size={16} color="#ef4444" style={{ margin: "0 8px" }} />}
                          <div style={{ fontSize: 11, color: s.color, background: `${s.color}22`, padding: "2px 8px", borderRadius: 99, whiteSpace: "nowrap" }}>
                            {s.label}
                          </div>
                          <div className="entry-actions" onClick={e => e.stopPropagation()}>
                            <button type="button" className="btn-icon" onClick={() => toggleReveal(entry.id)}>
                              {isRevealed ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                            <button type="button" className="btn-icon" onClick={() => copy(entry.password, "Password")}><Copy size={16} /></button>
                            <button type="button" className="btn-icon" onClick={() => { setSelected(entry); setModal("edit"); }}><Pencil size={16} /></button>
                            <button type="button" className="btn-icon" style={{ color: "var(--accent-danger)" }}
                              onClick={() => handleDelete(entry.id, entry.title)}><Trash2 size={16} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {tab === "generator" && <GeneratorPanel onToast={toast} />}
            {tab === "dashboard" && <DashboardPanel entries={entries} />}
            {tab === "health"    && <HealthPanel entries={entries} />}
            {tab === "audit"     && <AuditPanel />}
          </div>
        </div>
      </div>

      {modal === "add" && (
        <Modal title="Add Password" onClose={() => setModal(null)}>
          <EntryForm onSave={handleAdd} onCancel={() => setModal(null)} />
        </Modal>
      )}
      {modal === "edit" && selected && (
        <Modal title={`Edit ${selected.title}`} onClose={() => setModal(null)}>
          <EntryForm initial={selected} onSave={handleEdit} onCancel={() => setModal(null)} />
        </Modal>
      )}
      {modal === "view" && selected && (
        <Modal title={selected.title} onClose={() => setModal(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: "Username", value: selected.username },
              { label: "Password", value: selected.password, secret: true },
              ...(selected.url   ? [{ label: "URL",   value: selected.url }]   : []),
              ...(selected.notes ? [{ label: "Notes", value: selected.notes }] : []),
            ].map(({ label, value, secret }) => (
              <div key={label}>
                <div className="form-label">{label}</div>
                <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "10px 14px", fontSize: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, fontFamily: secret ? "monospace" : "inherit", wordBreak: "break-all" }}>
                  <span>{secret ? "••••••••••••" : value}</span>
                  <button type="button" className="btn-icon" onClick={() => copy(value, label)}><Copy size={15} /></button>
                </div>
              </div>
            ))}
            <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setModal("edit")}><Pencil size={14} /> Edit</button>
              <button type="button" className="btn btn-danger" onClick={() => handleDelete(selected.id, selected.title)}><Trash2 size={14} /> Delete</button>
            </div>
          </div>
        </Modal>
      )}
      {modal === "2fa" && (
        <Modal title="Two-Factor Authentication" onClose={() => setModal(null)}>
          <TwoFASettings />
        </Modal>
      )}
      {modal === "shortcuts" && (
        <Modal title="Keyboard Shortcuts" onClose={() => setModal(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {SHORTCUT_LIST.map((s, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
                <span style={{ fontSize: 14 }}>{s.description}</span>
                <kbd style={{ background: "var(--bg)", padding: "2px 8px", borderRadius: 4, fontSize: 12 }}>
                  {s.ctrlKey ? "Ctrl+" : ""}{s.key.toUpperCase()}
                </kbd>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {modal === "bulk" && (
        <Modal title="Bulk Actions" onClose={() => setModal(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button type="button" className="btn btn-danger" onClick={() => handleBulkAction("delete")}>
              <Trash2 size={14} /> Delete Selected ({selectedIds.size})
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => handleBulkAction("toggleFavorite")}>
              <Star size={14} /> Toggle Favorite
            </button>
            <div style={{ marginTop: 10 }}>
              <div className="form-label">Move to Category</div>
              <select className="form-input" id="bulk-category">
                {CATEGORIES.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}
              </select>
              <button type="button" className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => {
                const sel = (document.getElementById("bulk-category") as HTMLSelectElement)?.value;
                if (sel) handleBulkAction("updateCategory", sel);
              }}>Apply Category</button>
            </div>
          </div>
        </Modal>
      )}

      <div className="toast-wrap" style={{ pointerEvents: "none" }}>
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.ok ? "success" : "error"}`}>
            {t.ok ? <Check size={14} /> : <X size={14} />} {t.msg}
          </div>
        ))}
      </div>
    </>
  );
}
