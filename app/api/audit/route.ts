import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";


export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const logs = await prisma.auditLog.findMany({
    where:   { userId },
    orderBy: { createdAt: "desc" },
    take:    100,
  });

  return NextResponse.json(
    logs.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    }))
  );
}
