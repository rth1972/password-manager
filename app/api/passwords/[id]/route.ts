import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getPasswordById, updatePassword, deletePassword } from "@/lib/store";

const MAX_FIELD_LENGTH   = 1000;
const VALID_CATEGORIES   = ["Social", "Work", "Finance", "Shopping", "Other"];

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const { id } = await params;
  const entry  = await getPasswordById(id, userId);
  if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(entry);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  let body: Record<string, string>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { title, username, password, url, notes, category } = body;
  const patch: Record<string, string> = {};
  if (title    !== undefined) patch.title    = String(title).trim().slice(0, MAX_FIELD_LENGTH);
  if (username !== undefined) patch.username = String(username).trim().slice(0, MAX_FIELD_LENGTH);
  if (password !== undefined) patch.password = String(password).slice(0, MAX_FIELD_LENGTH);
  if (url      !== undefined) patch.url      = String(url).trim().slice(0, MAX_FIELD_LENGTH);
  if (notes    !== undefined) patch.notes    = String(notes).trim().slice(0, MAX_FIELD_LENGTH);
  if (category !== undefined) patch.category = VALID_CATEGORIES.includes(category) ? category : "Other";

  const { id }   = await params;
  const updated  = await updatePassword(id, userId, patch);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const { id } = await params;
  const ok     = await deletePassword(id, userId);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
