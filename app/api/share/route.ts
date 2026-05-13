import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { logAudit, AUDIT_ACTIONS } from "@/lib/auditLog";
import { randomBytes, createCipheriv } from "crypto";

interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

const ALG = "aes-256-gcm";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as SessionUser).id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { entryId, expiresInHours = 24 } = await req.json();

  // Get the password entry
  const { getPasswordById } = await import("@/lib/store");
  const entry = await getPasswordById(entryId, userId!);
  
  if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Create sharing token
  const token = randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);

  // Encrypt the password data for sharing
  const key = Buffer.from(process.env.VAULT_ENCRYPTION_KEY!, "hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALG, key, iv);
  const entryData = JSON.stringify({
    title: entry.title,
    username: entry.username,
    password: entry.password,
    url: entry.url,
  });

  const encrypted = Buffer.concat([cipher.update(entryData, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const encryptedData = `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;

  // Store in database
  const { prisma } = await import("@/lib/prisma");
  await prisma.sharedPassword.create({
    data: {
      token,
      expiresAt,
      encryptedData,
      userId: userId!,
    },
  });

  await logAudit(userId!, {
    action: AUDIT_ACTIONS.CREATE_PASSWORD,
    details: { entryId, action: "shared", expiresAt },
  });

  const shareUrl = `${process.env.NEXTAUTH_URL}/share/${token}`;
  return NextResponse.json({ url: shareUrl, expiresAt });
}
