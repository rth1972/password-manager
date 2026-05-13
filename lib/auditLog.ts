import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface AuditEvent {
  action: string;
  details?: Record<string, unknown>;
  req?: NextRequest;
}

export async function logAudit(userId: string, event: AuditEvent): Promise<void> {
  try {
    const ipAddress = event.req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const userAgent = event.req?.headers.get("user-agent");

    await prisma.auditLog.create({
      data: {
        action: event.action,
        details: event.details ? JSON.stringify(event.details) : null,
        ipAddress,
        userAgent,
        userId,
      },
    });
  } catch (error) {
    console.error("Failed to log audit event:", error);
  }
}

// API route to fetch audit logs
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const logs: any[] = await prisma.auditLog.findMany({
    where: { userId: userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(logs.map(log => ({
    ...log,
    details: log.details ? JSON.parse(log.details) : null,
  })));
}

export const AUDIT_ACTIONS = {
  LOGIN: "LOGIN",
  LOGOUT: "LOGOUT",
  LOGIN_2FA: "LOGIN_2FA",
  REGISTER: "REGISTER",
  CREATE_PASSWORD: "CREATE_PASSWORD",
  UPDATE_PASSWORD: "UPDATE_PASSWORD",
  DELETE_PASSWORD: "DELETE_PASSWORD",
  VIEW_PASSWORD: "VIEW_PASSWORD",
  COPY_PASSWORD: "COPY_PASSWORD",
  TOGGLE_FAVORITE: "TOGGLE_FAVORITE",
  ENABLE_2FA: "ENABLE_2FA",
  DISABLE_2FA: "DISABLE_2FA",
  EXPORT_VAULT: "EXPORT_VAULT",
  IMPORT_VAULT: "IMPORT_VAULT",
  BULK_DELETE: "BULK_DELETE",
};
