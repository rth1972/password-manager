import { randomBytes } from "crypto";
import { hash, compare } from "bcryptjs";
import speakeasy from "speakeasy";
import qrcode from "qrcode";

/** Generate a new TOTP secret for a user. */
export function generate2FASecret(email: string) {
  const secret = speakeasy.generateSecret({ length: 20 });
  return {
    secret: secret.base32,
    otpauthUrl:
      secret.otpauth_url ??
      `otpauth://totp/PasswordManager:${encodeURIComponent(email)}?secret=${secret.base32}&issuer=PasswordManager`,
  };
}

/** Generate QR code data URL from an otpauth URL. */
export async function generateQRCode(otpauthUrl: string): Promise<string> {
  return qrcode.toDataURL(otpauthUrl);
}

/** Verify a 6-digit TOTP token. window:1 allows ±30 s clock drift. */
export function verify2FAToken(secret: string, token: string): boolean {
  // Sanitise: TOTP tokens must be exactly 6 digits
  if (!/^\d{6}$/.test(token.trim())) return false;
  return speakeasy.totp.verify({
    secret,
    encoding: "base32",
    token:    token.trim(),
    window:   1,
  });
}

/**
 * Generate 10 one-time backup codes.
 *
 * #3 fix: uses bcrypt (cost 10) instead of HMAC-SHA256 keyed with NEXTAUTH_SECRET.
 * HMAC is fast — an attacker with the DB can brute-force 8-hex codes in seconds.
 * bcrypt makes that infeasible regardless of which key is used.
 *
 * Returns both plain (shown once to the user) and hashed (stored in DB).
 */
export async function generateBackupCodes(): Promise<{ plain: string[]; hashed: string[] }> {
  const plain: string[]  = [];
  const hashed: string[] = [];

  for (let i = 0; i < 10; i++) {
    // 4-byte hex → 8 uppercase hex chars, formatted as XXXX-XXXX
    const raw       = randomBytes(4).toString("hex").toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4)}`;
    plain.push(formatted);
    hashed.push(await hash(formatted, 10));
  }

  return { plain, hashed };
}

/**
 * Verify a backup code against stored bcrypt hashes.
 * Constant-time: always compares all codes regardless of early match
 * to avoid leaking information about the position of valid codes.
 *
 * Returns the remaining codes (with the used one removed) on success.
 */
export async function verifyBackupCode(
  storedHashes: string[],
  inputCode: string
): Promise<{ valid: boolean; remainingHashes: string[] }> {
  const normalised = inputCode.toUpperCase().trim();
  let matchIndex   = -1;

  // Compare all codes — don't short-circuit on first match
  await Promise.all(
    storedHashes.map(async (h, i) => {
      const ok = await compare(normalised, h);
      if (ok) matchIndex = i;
    })
  );

  if (matchIndex === -1) {
    return { valid: false, remainingHashes: storedHashes };
  }

  const remainingHashes = storedHashes.filter((_, i) => i !== matchIndex);
  return { valid: true, remainingHashes };
}
