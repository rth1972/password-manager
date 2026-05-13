import { checkPwnedPassword } from "./pwnedChecker";

export interface PasswordHealth {
  score: number;
  label: string;
  color: string;
  warnings: string[];
}

export function analyzePasswordHealth(
  entry: { password: string; createdAt: Date | string; updatedAt: Date | string },
  allEntries: { password: string; title: string; id: string }[]
): PasswordHealth {
  const warnings: string[] = [];
  let score = 100;

  // Check password strength
  const pw = entry.password;
  if (pw.length < 8) { warnings.push("Very short password"); score -= 40; }
  else if (pw.length < 12) { warnings.push("Short password"); score -= 20; }
  if (!/[A-Z]/.test(pw)) { warnings.push("No uppercase letters"); score -= 15; }
  if (!/[0-9]/.test(pw)) { warnings.push("No numbers"); score -= 15; }
  if (!/[^A-Za-z0-9]/.test(pw)) { warnings.push("No special characters"); score -= 15; }

  // Check if password was updated recently
  const updatedAt = new Date(entry.updatedAt);
  const daysSinceUpdate = (Date.now() - updatedAt.getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceUpdate > 180) { warnings.push("Password not updated in 6+ months"); score -= 20; }
  else if (daysSinceUpdate > 90) { warnings.push("Password not updated in 3+ months"); score -= 10; }

  // Check for reuse
  const otherPasswords = allEntries.filter(e => e.password === pw);
  if (otherPasswords.length > 1) {
    warnings.push(`Password reused in ${otherPasswords.length - 1} other entries`);
    score -= 25;
  }

  // Determine label and color
  let label: string, color: string;
  if (score >= 90) { label = "Excellent"; color = "#22c55e"; }
  else if (score >= 70) { label = "Good"; color = "#3b82f6"; }
  else if (score >= 50) { label = "Fair"; color = "#eab308"; }
  else if (score >= 30) { label = "Poor"; color = "#f97316"; }
  else { label = "Critical"; color = "#ef4444"; }

  return { score: Math.max(0, score), label, color, warnings };
}

export async function checkPasswordBreach(password: string): Promise<boolean> {
  try {
    return await checkPwnedPassword(password);
  } catch {
    return false; // Fail open - don't block user if service is down
  }
}
