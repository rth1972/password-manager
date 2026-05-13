import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hash } from "bcryptjs";
import { rateLimit } from "@/lib/rateLimit";

// Password policy
const MIN_PASSWORD_LENGTH = 12;
const MAX_INPUT_LENGTH    = 256; // prevent DoS via huge bcrypt inputs

export async function POST(req: NextRequest) {
  // Rate limit: 5 registration attempts per IP per 15 minutes
  const ip  = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl  = rateLimit(`register:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)) },
      }
    );
  }

  let body: { email?: string; password?: string; name?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { email, password, name } = body;

  // Input validation
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }
  if (typeof email !== "string" || typeof password !== "string") {
    return NextResponse.json({ error: "Invalid input types" }, { status: 400 });
  }
  if (email.length > MAX_INPUT_LENGTH || password.length > MAX_INPUT_LENGTH) {
    return NextResponse.json({ error: "Input too long" }, { status: 400 });
  }

  // Basic email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
  }

  // Password strength enforcement
  if (password.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json(
      { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` },
      { status: 400 }
    );
  }
  if (!/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return NextResponse.json(
      { error: "Password must contain uppercase, a number, and a special character" },
      { status: 400 }
    );
  }

  try {
    // bcrypt cost factor 12 (higher than default 10 — meaningfully slower for attackers)
    const hashedPassword = await hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        name: name?.slice(0, 100),
      },
    });
    return NextResponse.json(
      { success: true, user: { id: user.id, email: user.email } },
      { status: 201 }
    );
  } catch (e: unknown) {
    const code = (e as { code?: string })?.code;
    if (code === "P2002") {
      // Don't leak whether the email exists — use a generic message
      return NextResponse.json(
        { error: "Registration failed. Please try a different email." },
        { status: 400 }
      );
    }
    console.error("Registration error:", e);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
