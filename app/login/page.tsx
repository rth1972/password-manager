"use client";

import { signIn } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Shield } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [show2FA, setShow2FA] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const tokenRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (show2FA) tokenRef.current?.focus();
  }, [show2FA]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res: any = await signIn("credentials", {
      email,
      password,
      ...(show2FA ? { token } : {}),
      redirect: false,
    });
    setLoading(false);

    if (res?.error === "2FA_REQUIRED") {
      setShow2FA(true);
      setError("Enter your 2FA authentication code");
    } else if (res?.error === "INVALID_2FA") {
      setError("Invalid 2FA code. Try again.");
    } else if (res?.error) {
      setError("Invalid email or password");
    } else {
      window.location.href = "/";
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: "var(--bg)" }} suppressHydrationWarning>
      {/* Left - Branding */}
      <div className="hidden md:flex md:flex-col md:flex-1 justify-center items-center p-12 text-white relative overflow-hidden">
        <Image src="/bg.jpg" alt="" fill sizes="50vw" className="object-cover" priority />
        <div className="absolute inset-0 z-10" style={{ background: "rgba(26,24,31,0.92)" }} />

        <div className="relative z-20 text-center max-w-[400px]">
          <svg width="56" height="56" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="mx-auto mb-6">
            <defs>
              <linearGradient id="login-lock" x1="0" y1="0" x2="28" y2="28">
                <stop offset="0%" stopColor="#f4d157" />
                <stop offset="100%" stopColor="#ea9322" />
              </linearGradient>
            </defs>
            <rect width="28" height="28" rx="6" fill="#242424" />
            <rect x="0.5" y="0.5" width="27" height="27" rx="6" stroke="url(#login-lock)" strokeOpacity="0.5" />
            <path d="M14 6a4 4 0 00-4 4v2H8v10h12V12h-2v-2a4 4 0 00-4-4zm-2 6h4v-2a2 2 0 00-4 0v2z" fill="url(#login-lock)" />
          </svg>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#f3ba40]/30 text-xs font-semibold text-[#f3ba40] mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#f3ba40]" />
            Password Manager
          </div>

          <h1 className="text-3xl font-black tracking-tight leading-[1.15] mb-3">
            Welcome back
          </h1>
          <p className="text-sm text-white/60 leading-relaxed">
            Access your secure vault and manage your passwords.
          </p>
        </div>
      </div>

      {/* Right - Form */}
      <div className="flex-1 flex items-center justify-center p-6 relative" style={{ background: "var(--surface)" }}>
        <div className="w-full max-w-[380px]">
          <div className="mb-8">
            <svg width="32" height="32" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-4">
              <defs>
                <linearGradient id="login-sm" x1="0" y1="0" x2="28" y2="28">
                  <stop offset="0%" stopColor="#f4d157" />
                  <stop offset="100%" stopColor="#ea9322" />
                </linearGradient>
              </defs>
              <rect width="28" height="28" rx="6" fill="#242424" />
              <rect x="0.5" y="0.5" width="27" height="27" rx="6" stroke="url(#login-sm)" strokeOpacity="0.5" />
              <path d="M14 6a4 4 0 00-4 4v2H8v10h12V12h-2v-2a4 4 0 00-4-4zm-2 6h4v-2a2 2 0 00-4 0v2z" fill="url(#login-sm)" />
            </svg>
            <h2 className="text-xl font-bold tracking-tight" style={{ color: "var(--text)" }}>
              {show2FA ? "Two-Factor Auth" : "Sign in"}
            </h2>
            <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
              {show2FA ? "Enter the code from your authenticator app" : "Enter your credentials to continue"}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {!show2FA ? (
              <>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required suppressHydrationWarning />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required suppressHydrationWarning />
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Authentication Code</label>
                  <input ref={tokenRef} className="form-input" type="text" value={token} onChange={e => setToken(e.target.value)} placeholder="000000" required maxLength={6} style={{ textAlign: "center", letterSpacing: 8 }} />
                </div>
                <div className="flex items-center gap-2 mb-4 text-xs" style={{ color: "var(--text-muted)" }}>
                  <Shield size={14} /> Enter the 6-digit code from your authenticator app
                </div>
              </>
            )}

            {error && (
              <div className="px-3.5 py-2.5 rounded-lg mb-4 text-sm" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid var(--accent-danger)", color: "var(--accent-danger)" }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary w-full py-3 text-[15px] mt-2 flex items-center justify-center gap-2" disabled={loading} style={{ opacity: loading ? 0.6 : 1 }}>
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2" style={{ borderColor: "rgba(53,53,53,0.3)", borderTopColor: "#353535", animation: "spin 1s linear infinite" }} />
                  {show2FA ? "Verifying..." : "Signing in..."}
                </>
              ) : (
                show2FA ? "Verify Code" : "Sign In"
              )}
            </button>

            {show2FA && (
              <button type="button" className="btn btn-ghost w-full mt-2" onClick={() => { setShow2FA(false); setToken(""); setError(""); }}>
                Back to login
              </button>
            )}
          </form>

          {!show2FA && (
            <div className="mt-6 pt-6 text-center" style={{ borderTop: "1px solid var(--border)" }}>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {"Don't have an account? "}
                <a href="/register" className="font-semibold no-underline" style={{ color: "var(--accent)" }}>Create one</a>
              </p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
