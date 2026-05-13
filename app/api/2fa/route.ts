import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  generate2FASecret,
  generateQRCode,
  verify2FAToken,
  generateBackupCodes,
} from "@/lib/twoFactor";
import { encrypt, decrypt } from "@/lib/encryption";
import { rateLimit } from "@/lib/rateLimit";
import { logAudit, AUDIT_ACTIONS } from "@/lib/auditLog";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const user = await prisma.user.findUnique({
    where:  { id: userId },
    select: { twoFactorEnabled: true, backupCodes: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  return NextResponse.json({
    enabled:          user.twoFactorEnabled,
    backupCodesCount: user.backupCodes.length,
  });
}

export async function POST() {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const user = await prisma.user.findUnique({
    where:  { id: userId },
    select: { twoFactorEnabled: true, email: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  if (user.twoFactorEnabled) {
    return NextResponse.json({ error: "2FA is already enabled" }, { status: 400 });
  }

  const email = user.email ?? userId;
  const { secret, otpauthUrl } = generate2FASecret(email);
  const qrCode = await generateQRCode(otpauthUrl);

  await prisma.user.update({
    where: { id: userId },
    data:  { twoFactorSecret: encrypt(secret) },
  });

  return NextResponse.json({ secret, qrCode });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const rl = rateLimit(`2fa-confirm:${userId}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please wait." }, { status: 429 });
  }

  let token: string;
  try {
    ({ token } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!token || typeof token !== "string" || !/^\d{6}$/.test(token.trim())) {
    return NextResponse.json({ error: "A 6-digit token is required" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where:  { id: userId },
    select: { twoFactorSecret: true, twoFactorEnabled: true },
  });

  if (!user?.twoFactorSecret) {
    return NextResponse.json(
      { error: "2FA setup not started. Call POST /api/2fa first." },
      { status: 400 }
    );
  }
  if (user.twoFactorEnabled) {
    return NextResponse.json({ error: "2FA is already enabled" }, { status: 400 });
  }

  const secret = decrypt(user.twoFactorSecret);
  if (!verify2FAToken(secret, token.trim())) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  }

  const { plain, hashed } = await generateBackupCodes();

  await prisma.user.update({
    where: { id: userId },
    data:  { twoFactorEnabled: true, backupCodes: hashed },
  });

  await logAudit(userId, { action: AUDIT_ACTIONS.ENABLE_2FA });

  return NextResponse.json({
    success:     true,
    backupCodes: plain,
    message:     "2FA enabled. Save these backup codes — they will not be shown again.",
  });
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const user = await prisma.user.findUnique({
    where:  { id: userId },
    select: { twoFactorEnabled: true },
  });

  if (!user?.twoFactorEnabled) {
    return NextResponse.json({ error: "2FA is not enabled" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: userId },
    data:  { twoFactorEnabled: false, twoFactorSecret: null, backupCodes: [] },
  });

  await logAudit(userId, { action: AUDIT_ACTIONS.DISABLE_2FA });

  return NextResponse.json({ success: true });
}
