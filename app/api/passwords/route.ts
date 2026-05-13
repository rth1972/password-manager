import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAllPasswords, createPassword } from "@/lib/store";
import { rateLimit } from "@/lib/rateLimit";


const MAX_FIELD_LENGTH = 1000;
const VALID_CATEGORIES = ["Social", "Work", "Finance", "Shopping", "Other"];

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const rl = rateLimit(`read:${userId}`, 120, 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const entries = await getAllPasswords(userId);
  return NextResponse.json(entries);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId  = session?.user?.id;
  if (!userId) return unauthorized();

  const rl = rateLimit(`create:${userId}`, 60, 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { title, username, password, url, notes, category } = body as Record<string, string>;

  if (!title?.trim() || !username?.trim() || !password?.trim()) {
    return NextResponse.json(
      { error: "title, username and password are required" },
      { status: 400 }
    );
  }

  for (const [field, value] of Object.entries({ title, username, password, url, notes })) {
    if (value && value.length > MAX_FIELD_LENGTH) {
      return NextResponse.json({ error: `${field} is too long` }, { status: 400 });
    }
  }

  if (url) {
    try { new URL(url); } catch {
      return NextResponse.json({ error: "Invalid URL format" }, { status: 400 });
    }
  }

  const entry = await createPassword(userId, {
    title:    title.trim(),
    username: username.trim(),
    password,
    url:      url?.trim() ?? "",
    notes:    notes?.trim() ?? "",
    category: VALID_CATEGORIES.includes(category) ? category : "Other",
  });

  return NextResponse.json(entry, { status: 201 });
}
