"use client";

import { useState, useEffect } from "react";
import { Lock, Shield, Copy, Check } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import { AUDIT_ACTIONS } from "@/lib/auditLog";

function TwoFASettings() {
  const [enabled, setEnabled] = useState(false);
  const [secret, setSecret] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [token, setToken] = useState("");
  const [step, setStep] = useState<"status" | "setup" | "verify" | "codes">("status");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/2fa")
      .then(r => {
        if (!r.ok) throw new Error("Unauthorized");
        return r.json();
      })
      .then(data => {
        setEnabled(data.enabled);
        if (data.enabled) setStep("status");
      })
      .catch(() => setError("Failed to load 2FA status - make sure you're logged in"));
  }, []);

  const handleSetup = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/2fa", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setSecret(data.secret);
        setQrCode(data.qrCode);
        setStep("setup");
      } else {
        setError(data.error || "Failed to setup 2FA");
      }
    } catch {
      setError("Failed to setup 2FA");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/2fa", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, useBackupCode: false }),
      });
      const data = await res.json();
      if (res.ok) {
        setEnabled(true);
        if (data.backupCodes) setBackupCodes(data.backupCodes);
        setStep("codes");
      } else {
        setError(data.error || "Failed to verify token");
      }
    } catch {
      setError("Failed to verify token");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    if (!confirm("Disable 2FA? This will make your account less secure.")) return;
    setLoading(true);
    try {
      const res = await fetch("/api/2fa", { method: "DELETE" });
      if (res.ok) {
        setEnabled(false);
        setStep("status");
        setSecret("");
        setQrCode("");
        setBackupCodes([]);
      }
    } catch {
      setError("Failed to disable 2FA");
    } finally {
      setLoading(false);
    }
  };

  const copySecret = async () => {
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div className="px-3.5 py-2.5 rounded-lg text-sm" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid var(--accent-danger)", color: "var(--accent-danger)" }}>
          {error}
        </div>
      )}

      {step === "status" && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Shield size={20} color={enabled ? "green" : "gray"} />
            <div>
              <div className="font-semibold">Two-Factor Authentication</div>
              <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                {enabled ? "Enabled - your account is protected" : "Disabled - enable for better security"}
              </div>
            </div>
          </div>

          {enabled ? (
            <button type="button" className="btn btn-danger" onClick={handleDisable} disabled={loading}>
              {loading ? "Disabling..." : "Disable 2FA"}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleSetup} disabled={loading}>
              <Lock size={16} /> Setup 2FA
            </button>
          )}
        </div>
      )}

      {step === "setup" && (
        <div className="flex flex-col gap-4">
          <div>
            <h4 className="text-sm font-semibold mb-2">1. Scan QR Code</h4>
            {qrCode && (
              <div className="bg-white p-4 rounded-lg inline-block">
                <img src={qrCode} alt="QR Code" className="w-[200px] h-[200px]" />
              </div>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">2. Or enter this secret manually</h4>
            <div className="flex justify-between items-center px-3.5 py-2.5 rounded-lg font-mono text-xs" style={{ background: "var(--bg)" }}>
              <span>{secret}</span>
              <button type="button" className="btn-icon" onClick={copySecret}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">3. Verify</h4>
            <input
              className="form-input"
              value={token}
              onChange={e => setToken(e.target.value)}
              placeholder="Enter 6-digit code from authenticator app"
              style={{ fontSize: 14 }}
            />
            <button
              type="button"
              className="btn btn-primary mt-2"
              onClick={handleVerify}
              disabled={loading || token.length < 6}
            >
              {loading ? "Verifying..." : "Verify & Enable"}
            </button>
          </div>
        </div>
      )}

      {step === "codes" && (
        <div>
          <div className="p-4 rounded-lg mb-4" style={{ background: "rgba(34,197,94,0.1)" }}>
            <div className="font-semibold" style={{ color: "green" }}>✓ 2FA Enabled!</div>
            <div className="text-xs mt-1">Your account is now protected with two-factor authentication.</div>
          </div>
          {backupCodes.length > 0 && (
            <div className="p-4 rounded-lg mb-4" style={{ background: "rgba(255,193,7,0.1)", border: "1px solid #f59e0b" }}>
              <div className="font-semibold text-sm mb-2" style={{ color: "#92400e" }}>Save these backup codes</div>
              <p className="text-xs mb-3" style={{ color: "#92400e" }}>Each code can be used once to access your account if you lose your authenticator device.</p>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                {backupCodes.map((code, i) => (
                  <div key={i} className="px-2 py-1.5 rounded" style={{ background: "rgba(255,255,255,0.5)" }}>{code}</div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Backup codes are shown once. Save them in a secure place.
          </p>
        </div>
      )}
    </div>
  );
}

export default TwoFASettings;
