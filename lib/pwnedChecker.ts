const PWNED_API = "https://api.pwnedpasswords.com/range/";

/**
 * Check if a password has been exposed in data breaches
 * Uses k-anonymity: only sends first 5 chars of SHA-1 hash
 */
export async function checkPwnedPassword(password: string): Promise<boolean> {
  const crypto = await import("crypto");
  const sha1 = crypto.createHash("sha1").update(password).digest("hex").toUpperCase();
  const prefix = sha1.slice(0, 5);
  const suffix = sha1.slice(5);

  const response = await fetch(`${PWNED_API}${prefix}`);
  if (!response.ok) return false;

  const text = await response.text();
  const lines = text.split("\n");

  for (const line of lines) {
    const [hashSuffix, count] = line.split(":");
    if (hashSuffix === suffix) {
      return parseInt(count) > 0;
    }
  }

  return false;
}
