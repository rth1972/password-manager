"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUser } from "@/lib/prisma";
import Image from "next/image";
import { Lock, Key, Sparkles, BarChart3 } from "lucide-react";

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
      {/* Left side - Branding with Background Image (hidden on mobile) */}
      <div className="hidden md:flex md:flex-col md:flex-1 justify-center items-center p-12 text-white relative overflow-hidden">
        <Image
          src="/bg.jpg"
          alt=""
          fill
          sizes="50vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 z-10" style={{ background: "rgba(99, 102, 241, 0.7)" }} />
        <div className="absolute w-[300px] h-[300px] rounded-full top-[-100px] right-[-100px] z-10" style={{ background: "rgba(255,255,255,0.1)" }} />
        <div className="absolute w-[200px] h-[200px] rounded-full bottom-[-50px] left-[-50px] z-10" style={{ background: "rgba(255,255,255,0.1)" }} />

        <div className="relative z-20 text-center">
          <Lock size={64} className="mb-6" />
          <h1 className="text-4xl font-bold mb-4 tracking-tight">
            Password Manager
          </h1>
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

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center p-12 relative" style={{ background: "var(--surface)" }}>
        <div className="w-full max-w-[400px] relative z-20">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold mb-2 tracking-tight" style={{ color: "var(--text)" }}>
              Create Account
            </h2>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              Get started with your password manager
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Name (optional)</label>
              <input
                className="form-input"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                style={{ fontSize: 14 }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="form-input"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                style={{ fontSize: 14 }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                required
                style={{ fontSize: 14 }}
              />
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-lg mb-4 text-sm" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid var(--accent-danger)", color: "var(--accent-danger)" }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary w-full py-3 text-[15px] font-semibold mt-2 flex items-center justify-center gap-2"
              disabled={loading}
              style={{ opacity: loading ? 0.6 : 1 }}
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2" style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: "white", animation: "spin 1s linear infinite" }} />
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

          <p className="mt-4 text-[11px] text-center opacity-60" style={{ color: "var(--text-muted)" }}>
            By creating an account, you agree to our Terms of Service and Privacy Policy
          </p>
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
