import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAllPasswords, updatePassword, deletePassword } from "@/lib/store";
import { logAudit, AUDIT_ACTIONS } from "@/lib/auditLog";
import { analyzePasswordHealth, checkPasswordBreach } from "@/lib/passwordHealth";

interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as SessionUser).id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const entries = await getAllPasswords(userId!);
  
  // Analyze health for each entry
  const healthReport = entries.map(entry => ({
    ...entry,
    health: analyzePasswordHealth(entry, entries),
    breached: false, // Will check async
  }));

  // Async breach check (don't block response)
  Promise.all(
    healthReport.map(async (item) => {
      item.breached = await checkPasswordBreach(item.password);
    })
  ).catch(err => console.error("Breach check failed:", err));

  // Summary stats
  const summary = {
    total: entries.length,
    excellent: healthReport.filter(e => e.health.score >= 90).length,
    good: healthReport.filter(e => e.health.score >= 70 && e.health.score < 90).length,
    fair: healthReport.filter(e => e.health.score >= 50 && e.health.score < 70).length,
    poor: healthReport.filter(e => e.health.score >= 30 && e.health.score < 50).length,
    critical: healthReport.filter(e => e.health.score < 30).length,
    reused: healthReport.filter(e => e.health.warnings.some(w => w.includes("reused"))).length,
    breached: healthReport.filter(e => e.breached).length,
  };

  return NextResponse.json({ entries: healthReport, summary });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as SessionUser).id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { entryIds, action, category } = await req.json();

  if (!Array.isArray(entryIds) || entryIds.length === 0) {
    return NextResponse.json({ error: "No entries specified" }, { status: 400 });
  }

  let count =0;
  const { bulkDelete, bulkUpdateCategory, bulkToggleFavorite } = await import("@/lib/bulkOperations");

  switch (action) {
    case "delete":
      count = await bulkDelete(entryIds, userId!);
      await logAudit(userId!, {
        action: AUDIT_ACTIONS.BULK_DELETE,
        details: { count, entryIds },
      });
      break;
    case "updateCategory":
      if (!category) return NextResponse.json({ error: "Category required" }, { status: 400 });
      count = await bulkUpdateCategory(entryIds, userId!, category);
      break;
    case "toggleFavorite":
      count = await bulkToggleFavorite(entryIds, userId!);
      break;
    default:
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  return NextResponse.json({ success: true, count });
}
