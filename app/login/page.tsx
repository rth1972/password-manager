"use client";

import { signIn } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import { Lock, Shield, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken]       = useState("");
  const [show2FA, setShow2FA]   = useState(false);
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const tokenRef                = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (show2FA) tokenRef.current?.focus();
  }, [show2FA]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res: any = await signIn("credentials", {
      email,
      password,
      ...(show2FA ? { token } : {}),
      redirect: false,
    });
    setLoading(false);

    if (res?.error === "2FA_REQUIRED") {
      setShow2FA(true);
      setError("Enter the code from your authenticator app.");
    } else if (res?.error === "INVALID_2FA") {
      setError("Invalid 2FA code. Please try again.");
    } else if (res?.error) {
      setError("Invalid email or password.");
    } else {
      window.location.href = "/";
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 400 }}>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: "var(--surface)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", boxShadow: "var(--shadow)" }}>
            <Lock size={24} color="var(--accent)" />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", margin: 0 }}>
            {show2FA ? "Two-Factor Auth" : "Welcome back"}
          </h1>
          <p style={{ fontSize: 14, color: "var(--text-muted)", marginTop: 6 }}>
            {show2FA ? "Enter the code from your authenticator app" : "Sign in to your vault"}
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: 28 }}>
          <form onSubmit={handleSubmit}>
            {!show2FA ? (
              <>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    className="form-input"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div style={{ position: "relative" }}>
                    <input
                      className="form-input"
                      type={showPw ? "text" : "password"}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      style={{ paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(v => !v)}
                      style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", display: "flex", padding: 4 }}
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="form-group">
                <label className="form-label">Authentication Code</label>
                <input
                  ref={tokenRef}
                  className="form-input"
                  type="text"
                  inputMode="numeric"
                  value={token}
                  onChange={e => setToken(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  required
                  style={{ textAlign: "center", fontSize: 22, fontFamily: "monospace", letterSpacing: 10 }}
                />
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 12, color: "var(--text-muted)" }}>
                  <Shield size={13} /> 6-digit code from your authenticator app
                </div>
              </div>
            )}

            {error && (
              <div style={{ background: "rgba(239,68,68,0.08)", border: "1px solid var(--accent-danger)", borderRadius: "var(--radius-sm)", padding: "10px 14px", fontSize: 13, color: "var(--accent-danger)", marginBottom: 16 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: "100%", justifyContent: "center", padding: "11px 16px", fontSize: 15, opacity: loading ? 0.65 : 1, marginTop: 4 }}
            >
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 15, height: 15, borderRadius: "50%", border: "2px solid rgba(53,53,53,0.3)", borderTopColor: "#353535", animation: "spin 0.8s linear infinite", display: "inline-block" }} />
                  {show2FA ? "Verifying…" : "Signing in…"}
                </span>
              ) : (
                show2FA ? "Verify Code" : "Sign In"
              )}
            </button>

            {show2FA && (
              <button
                type="button"
                className="btn btn-ghost"
                style={{ width: "100%", justifyContent: "center", marginTop: 10 }}
                onClick={() => { setShow2FA(false); setToken(""); setError(""); }}
              >
                ← Back to login
              </button>
            )}
          </form>
        </div>

        {/* Footer link */}
        {!show2FA && (
          <p style={{ textAlign: "center", fontSize: 13, color: "var(--text-muted)", marginTop: 20 }}>
            Don&apos;t have an account?{" "}
            <a href="/register" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>
              Create one
            </a>
          </p>
        )}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
