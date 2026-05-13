"use client";

import { signIn } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Lock, Key, Sparkles, BarChart3, Shield } from "lucide-react";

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
      <div className="hidden md:flex md:flex-col md:flex-1 justify-center items-center p-12 text-white relative overflow-hidden">
        <Image src="/bg.jpg" alt="" fill sizes="50vw" className="object-cover" priority />
        <div className="absolute inset-0 z-10" style={{ background: "rgba(99, 102, 241, 0.7)" }} />
        <div className="absolute w-[300px] h-[300px] rounded-full top-[-100px] right-[-100px] z-10" style={{ background: "rgba(255,255,255,0.1)" }} />
        <div className="absolute w-[200px] h-[200px] rounded-full bottom-[-50px] left-[-50px] z-10" style={{ background: "rgba(255,255,255,0.1)" }} />

        <div className="relative z-20 text-center">
          <Lock size={64} className="mb-6" />
          <h1 className="text-4xl font-bold mb-4 tracking-tight">Password Manager</h1>
          <p className="text-base opacity-90 max-w-[400px] leading-relaxed">
            Secure, elegant, and simple. Manage your passwords with confidence.
          </p>

          <div className="mt-12 flex flex-col gap-4 w-full max-w-[320px]">
            {[
              { icon: <Key size={24} />, title: "Vault", desc: "Store all passwords securely" },
              { icon: <Sparkles size={24} />, title: "Generator", desc: "Create strong passwords" },
              { icon: <BarChart3 size={24} />, title: "Dashboard", desc: "Monitor security health" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-4 opacity-90">
                <div className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center" style={{ background: "rgba(255,255,255,0.15)" }}>
                  {item.icon}
                </div>
                <div className="text-left">
                  <div className="font-semibold text-[15px] mb-0.5">{item.title}</div>
                  <div className="text-xs opacity-80">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-12 relative" style={{ background: "var(--surface)" }}>
        <div className="w-full max-w-[400px] relative z-20">
          <div className="!mb-8 text-center">
            <h2 className="text-3xl font-bold mb-2 tracking-tight" style={{ color: "var(--text)" }}>
              {show2FA ? "Two-Factor Auth" : "Welcome Back"}
            </h2>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {show2FA ? "Enter the code from your authenticator app" : "Sign in to your account"}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {!show2FA ? (
              <>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required style={{ fontSize: 14 }} suppressHydrationWarning />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required style={{ fontSize: 14 }} suppressHydrationWarning />
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Authentication Code</label>
                  <input ref={tokenRef} className="form-input" type="text" value={token} onChange={e => setToken(e.target.value)} placeholder="000000" required maxLength={6} style={{ fontSize: 14, textAlign: "center", letterSpacing: 8 }} />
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

            <button type="submit" className="btn btn-primary w-full py-3 text-[15px] font-semibold mt-2 flex items-center justify-center gap-2" disabled={loading} style={{ opacity: loading ? 0.6 : 1 }}>
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2" style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: "white", animation: "spin 1s linear infinite" }} />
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
            <>
              <div className="mt-6 pt-6 text-center" style={{ borderTop: "1px solid var(--border)" }}>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {"Don't have an account? "}
                  <a href="/register" className="font-semibold no-underline" style={{ color: "var(--accent)" }}>Create one</a>
                </p>
              </div>
              <p className="mt-4 text-[11px] text-center opacity-60" style={{ color: "var(--text-muted)" }}>
                By signing in, you agree to our Terms of Service and Privacy Policy
              </p>
            </>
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
