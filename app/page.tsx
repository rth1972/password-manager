import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import Link from "next/link";
import Image from "next/image";
import App from "@/components/App";
import SessionWrapper from "@/components/SessionWrapper";

export default async function Page() {
  const session = await getServerSession(authOptions);
  if (session) {
    return (
      <SessionWrapper>
        <App />
      </SessionWrapper>
    );
  }

  return (
    <div className="bg-[#19171c] text-white min-h-screen">
      {/* ─── Navbar ─────────────────────────────────────── */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2.5 no-underline group">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
            <defs>
              <linearGradient id="logo-grad" x1="0" y1="0" x2="28" y2="28">
                <stop offset="0%" stopColor="#f4d157" />
                <stop offset="100%" stopColor="#ea9322" />
              </linearGradient>
            </defs>
            <rect width="28" height="28" rx="6" fill="#242424" />
            <rect x="0.5" y="0.5" width="27" height="27" rx="6" stroke="url(#logo-grad)" strokeOpacity="0.5" />
            <path d="M14 6a4 4 0 00-4 4v2H8v10h12V12h-2v-2a4 4 0 00-4-4zm-2 6h4v-2a2 2 0 00-4 0v2z" fill="url(#logo-grad)" />
          </svg>
          <div>
            <div className="text-lg font-black tracking-tight">Vault</div>
            <div className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#f3ba40] -mt-0.5">Password Manager</div>
          </div>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/login" className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#cccccc] hover:text-white transition-colors no-underline">
            Sign In
          </Link>
          <Link href="/register" className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#353535] no-underline bg-[#f3ba40] hover:bg-[#ffd83c] transition-all shadow-lg shadow-black/25">
            Get Started
          </Link>
        </div>
      </nav>

      {/* ─── Hero ─────────────────────────────────────── */}
      <section className="px-6 max-w-6xl mx-auto pt-16 pb-28">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#f3ba40]/30 text-xs font-semibold text-[#f3ba40] mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f3ba40]" />
              Enterprise-Grade Security
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black leading-[1.05] mb-6">
              Your passwords,<br />
              <span className="bg-gradient-to-r from-[#f4d157] to-[#ea9322] bg-clip-text text-transparent">securely managed</span>
            </h1>
            <p className="text-base md:text-lg text-[#cccccc] leading-relaxed max-w-[520px] mx-auto lg:mx-0 mb-10">
              Store, generate, and monitor your passwords with AES-256 encryption. 
              Simple, elegant, and yours.
            </p>
            <div className="flex items-center gap-4 justify-center lg:justify-start">
              <Link href="/register" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-[#353535] bg-[#f3ba40] hover:bg-[#ffd83c] transition-all shadow-lg shadow-black/25 no-underline">
                Create Free Account
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </Link>
              <Link href="/login" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white border-2 border-[#8a8a8b] hover:border-[#f3ba40] hover:text-[#f3ba40] transition-colors no-underline">
                Sign In
              </Link>
            </div>
          </div>
          <div className="flex-1 w-full max-w-[480px]">
            <div className="p-8 rounded-xl bg-[#242424] border border-[#505050]">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#f4d157] to-[#ea9322] flex items-center justify-center shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#353535" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </div>
                <div>
                  <div className="font-bold text-white">Password Health</div>
                  <div className="text-xs text-[#bebebe]">Your vault at a glance</div>
                </div>
              </div>
              <div className="space-y-4">
                {[
                  { label: "Strong passwords", pct: 78, color: "#22c55e" },
                  { label: "Reused passwords", pct: 15, color: "#f59e0b" },
                  { label: "Breached passwords", pct: 7, color: "#ef4444" },
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-[#cccccc]">{item.label}</span>
                      <span className="font-mono text-[#f3ba40]">{item.pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#353535] overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${item.pct}%`, background: item.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Divider ────────────────────────────────────── */}
      <div className="border-y border-[#505050]" />

      {/* ─── Features ──────────────────────────────────── */}
      <section className="px-6 py-20 max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f3ba40] mb-3">Features</div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-black leading-[1.15] mb-4">Everything you need</h2>
          <p className="text-[#cccccc] max-w-[520px] mx-auto leading-relaxed">
            Built for security and ease of use. No compromises.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
              title: "Secure Vault",
              desc: "AES-256 encrypted password storage with zero-knowledge architecture. Your data stays yours.",
            },
            {
              icon: <><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" /><path d="M20 3v4" /><path d="M22 5h-4" /></>,
              title: "Smart Generator",
              desc: "Generate strong passwords and memorable passphrases instantly. Customize length, symbols, and more.",
            },
            {
              icon: <><path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></>,
              title: "Security Dashboard",
              desc: "Monitor password health, detect breaches, track reused credentials, and get actionable security insights.",
            },
          ].map((item, i) => (
            <div key={i} className="p-8 rounded-xl bg-[#242424] border border-[#505050] hover:border-[#f3ba40]/30 transition-colors group">
              <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-[#f4d157] to-[#ea9322] flex items-center justify-center mb-5">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#353535" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  {item.icon}
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">{item.title}</h3>
              <p className="text-sm text-[#cccccc] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Divider ────────────────────────────────────── */}
      <div className="border-y border-[#505050]" />

      {/* ─── Stats ──────────────────────────────────────── */}
      <section className="px-6 py-14 max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: "256", suffix: "-bit", label: "Encryption" },
            { value: "99.9", suffix: "%", label: "Uptime" },
            { value: "2FA", suffix: "", label: "Two-Factor Auth" },
            { value: "Open", suffix: " Source", label: "Auditable Code" },
          ].map((item, i) => (
            <div key={i}>
              <div className="text-3xl md:text-4xl font-black">
                {item.value}<span className="text-[#f3ba40]">{item.suffix}</span>
              </div>
              <div className="text-sm text-[#bebebe] font-medium mt-1">{item.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Divider ────────────────────────────────────── */}
      <div className="border-y border-[#505050]" />

      {/* ─── Footer ─────────────────────────────────────── */}
      <footer className="px-6 py-12 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
              <defs>
                <linearGradient id="logo-grad-sm" x1="0" y1="0" x2="28" y2="28">
                  <stop offset="0%" stopColor="#f4d157" />
                  <stop offset="100%" stopColor="#ea9322" />
                </linearGradient>
              </defs>
              <rect width="28" height="28" rx="6" fill="#242424" />
              <rect x="0.5" y="0.5" width="27" height="27" rx="6" stroke="url(#logo-grad-sm)" strokeOpacity="0.5" />
              <path d="M14 6a4 4 0 00-4 4v2H8v10h12V12h-2v-2a4 4 0 00-4-4zm-2 6h4v-2a2 2 0 00-4 0v2z" fill="url(#logo-grad-sm)" />
            </svg>
            <div>
              <div className="text-base font-black tracking-tight">Vault</div>
              <div className="text-[8px] font-semibold uppercase tracking-[0.15em] text-[#f3ba40] -mt-0.5">Password Manager</div>
            </div>
          </div>
          <div className="text-sm text-[#bebebe]">
            &copy; {new Date().getFullYear()} Vault Password Manager. All rights reserved.
          </div>
          <div className="flex items-center gap-4 text-sm text-[#bebebe]">
            <Link href="/login" className="hover:text-[#f3ba40] transition-colors no-underline text-[#bebebe]">Sign In</Link>
            <Link href="/register" className="hover:text-[#f3ba40] transition-colors no-underline text-[#bebebe]">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
