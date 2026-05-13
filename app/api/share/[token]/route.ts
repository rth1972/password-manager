import { NextRequest, NextResponse } from "next/server";
import { createDecipheriv } from "crypto";

const ALG = "aes-256-gcm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const { prisma } = await import("@/lib/prisma");
  const shared = await prisma.sharedPassword.findUnique({ where: { token } });

  if (!shared || shared.viewed || new Date() > shared.expiresAt) {
    return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });
  }

  const key = Buffer.from(process.env.VAULT_ENCRYPTION_KEY!, "hex");
  const parts = shared.encryptedData.split(":");
  const [ivHex, tagHex, dataHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(tagHex, "hex");
  const data = Buffer.from(dataHex, "hex");

  const decipher = createDecipheriv(ALG, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");

  await prisma.sharedPassword.update({
    where: { token },
    data: { viewed: true },
  });

  return NextResponse.json(JSON.parse(decrypted));
}
