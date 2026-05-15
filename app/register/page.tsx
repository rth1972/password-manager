"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });

      if (res.ok) {
        router.push("/login");
      } else {
        const data = await res.json();
        setError(data.error || "Registration failed");
      }
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setLoading(false);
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
              <linearGradient id="reg-lock" x1="0" y1="0" x2="28" y2="28">
                <stop offset="0%" stopColor="#f4d157" />
                <stop offset="100%" stopColor="#ea9322" />
              </linearGradient>
            </defs>
            <rect width="28" height="28" rx="6" fill="#242424" />
            <rect x="0.5" y="0.5" width="27" height="27" rx="6" stroke="url(#reg-lock)" strokeOpacity="0.5" />
            <path d="M14 6a4 4 0 00-4 4v2H8v10h12V12h-2v-2a4 4 0 00-4-4zm-2 6h4v-2a2 2 0 00-4 0v2z" fill="url(#reg-lock)" />
          </svg>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#f3ba40]/30 text-xs font-semibold text-[#f3ba40] mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#f3ba40]" />
            Password Manager
          </div>

          <h1 className="text-3xl font-black tracking-tight leading-[1.15] mb-3">
            Get started free
          </h1>
          <p className="text-sm text-white/60 leading-relaxed">
            Create your account and take control of your passwords.
          </p>
        </div>
      </div>

      {/* Right - Form */}
      <div className="flex-1 flex items-center justify-center p-6 relative" style={{ background: "var(--surface)" }}>
        <div className="w-full max-w-[380px]">
          <div className="mb-8">
            <svg width="32" height="32" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-4">
              <defs>
                <linearGradient id="reg-sm" x1="0" y1="0" x2="28" y2="28">
                  <stop offset="0%" stopColor="#f4d157" />
                  <stop offset="100%" stopColor="#ea9322" />
                </linearGradient>
              </defs>
              <rect width="28" height="28" rx="6" fill="#242424" />
              <rect x="0.5" y="0.5" width="27" height="27" rx="6" stroke="url(#reg-sm)" strokeOpacity="0.5" />
              <path d="M14 6a4 4 0 00-4 4v2H8v10h12V12h-2v-2a4 4 0 00-4-4zm-2 6h4v-2a2 2 0 00-4 0v2z" fill="url(#reg-sm)" />
            </svg>
            <h2 className="text-xl font-bold tracking-tight" style={{ color: "var(--text)" }}>
              Create Account
            </h2>
            <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
              Get started with your password manager
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Name (optional)</label>
              <input className="form-input" type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 8 characters" required />
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-lg mb-4 text-sm" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid var(--accent-danger)", color: "var(--accent-danger)" }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary w-full py-3 text-[15px] mt-2 flex items-center justify-center gap-2" disabled={loading} style={{ opacity: loading ? 0.6 : 1 }}>
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2" style={{ borderColor: "rgba(53,53,53,0.3)", borderTopColor: "#353535", animation: "spin 1s linear infinite" }} />
                  Creating account...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 text-center" style={{ borderTop: "1px solid var(--border)" }}>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {"Already have an account? "}
              <a href="/login" className="font-semibold no-underline" style={{ color: "var(--accent)" }}>
                Sign in
              </a>
            </p>
          </div>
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
