import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAllPasswords, createPassword } from "@/lib/store";
import { encrypt } from "@/lib/encryption";
import { logAudit, AUDIT_ACTIONS } from "@/lib/auditLog";
import { prisma } from "@/lib/prisma";
import { compare } from "bcryptjs";
import { rateLimit } from "@/lib/rateLimit";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const rl = rateLimit(`export:${userId}`, 5, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Export rate limit reached. Try again later." }, { status: 429 });
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Master password required. Send it as: Authorization: Bearer <base64(password)>" },
      { status: 401 }
    );
  }

  let masterPassword: string;
  try {
    masterPassword = Buffer.from(authHeader.slice(7), "base64").toString("utf8");
  } catch {
    return NextResponse.json({ error: "Invalid authorization header" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where:  { id: userId },
    select: { password: true },
  });

  if (!user?.password || !(await compare(masterPassword, user.password))) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 403 });
  }

  const entries = await getAllPasswords(userId);

  const payload = JSON.stringify({
    version:    "1.0",
    exportedAt: new Date().toISOString(),
    entries: entries.map(e => ({
      title:    e.title,
      username: e.username,
      password: e.password,
      url:      e.url,
      notes:    e.notes,
      category: e.category,
      favorite: e.favorite,
    })),
  });

  const encryptedPayload = encrypt(payload);

  await logAudit(userId, {
    action:  AUDIT_ACTIONS.EXPORT_VAULT,
    details: { count: entries.length },
    req,
  });

  return new NextResponse(encryptedPayload, {
    headers: {
      "Content-Disposition": `attachment; filename="vault-export-${Date.now()}.enc"`,
      "Content-Type":        "text/plain; charset=utf-8",
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const rl = rateLimit(`import:${userId}`, 3, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Import rate limit reached. Try again later." }, { status: 429 });
  }

  let body: { entries?: unknown[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { entries } = body;
  if (!Array.isArray(entries) || entries.length === 0) {
    return NextResponse.json({ error: "entries must be a non-empty array" }, { status: 400 });
  }

  if (entries.length > 10_000) {
    return NextResponse.json({ error: "Import limited to 10,000 entries" }, { status: 400 });
  }

  const VALID_CATEGORIES = new Set(["Social", "Work", "Finance", "Shopping", "Other"]);
  let imported = 0;

  for (const raw of entries) {
    const entry    = raw as Record<string, unknown>;
    const title    = typeof entry.title    === "string" && entry.title.trim()    ? entry.title.trim()    : "Imported";
    const username = typeof entry.username === "string"                          ? entry.username.trim() : "";
    const password = typeof entry.password === "string" && entry.password.trim() ? entry.password        : null;

    if (!password) continue;

    const category = typeof entry.category === "string" && VALID_CATEGORIES.has(entry.category)
      ? entry.category : "Other";

    try {
      await createPassword(userId, {
        title, username, password,
        url:   typeof entry.url   === "string" ? entry.url.trim()   : "",
        notes: typeof entry.notes === "string" ? entry.notes.trim() : "",
        category,
      });
      imported++;
    } catch (err) {
      console.error("Failed to import entry:", err);
    }
  }

  await logAudit(userId, {
    action:  AUDIT_ACTIONS.IMPORT_VAULT,
    details: { imported, total: entries.length },
    req,
  });

  return NextResponse.json({ success: true, imported, skipped: entries.length - imported });
}
