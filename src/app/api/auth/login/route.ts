import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureReady } from "@/lib/seed";
import { toPublicUser, verifyPassword } from "@/lib/auth";
import { firstError, validateEmail, validatePassword } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  await ensureReady();
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const fieldErrors = {
    email: validateEmail(email),
    password: validatePassword(password, "login"),
  };
  const message = firstError(fieldErrors);
  if (message) {
    return NextResponse.json({ error: message, fieldErrors }, { status: 400 });
  }

  const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = found[0];
  if (!user?.passwordHash) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  return NextResponse.json({ user: toPublicUser(user) });
}
