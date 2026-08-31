import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureReady } from "@/lib/seed";
import { hashPassword, makeResetCode } from "@/lib/auth";
import { firstError, validateEmail, validatePassword, validateResetCode } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Password recovery without email delivery: the account's student ID
 * (or the management access code) acts as the identity check, and the
 * one-time code is returned for the device to confirm.
 */
export async function POST(req: Request) {
  await ensureReady();
  const body = await req.json().catch(() => ({}));
  const step = String(body.step ?? "request");
  const email = String(body.email ?? "").trim().toLowerCase();

  if (step === "request") {
    const emailErr = validateEmail(email);
    if (emailErr) return NextResponse.json({ error: emailErr, fieldErrors: { email: emailErr } }, { status: 400 });

    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = found[0];
    // Uniform response avoids account enumeration.
    if (!user) return NextResponse.json({ sent: true });

    const identifier = String(body.identifier ?? "").trim().toUpperCase();
    const isStudent = user.role !== "admin";
    const ok = isStudent
      ? identifier && (user.studentId ?? "").toUpperCase() === identifier
      : identifier === "CAMPUS-ADMIN";
    if (!ok) {
      return NextResponse.json(
        {
          error: isStudent ? "Student ID does not match this account" : "Management access code does not match",
          fieldErrors: { identifier: "Verification failed" },
        },
        { status: 400 },
      );
    }

    const code = makeResetCode();
    await db
      .update(users)
      .set({ resetCode: code, resetExpiresAt: new Date(Date.now() + 15 * 60 * 1000) })
      .where(eq(users.id, user.id));

    return NextResponse.json({ sent: true, code, expiresInMinutes: 15, isStudent });
  }

  if (step === "confirm") {
    const password = String(body.password ?? "");
    const fieldErrors = {
      email: validateEmail(email),
      code: validateResetCode(String(body.code ?? "")),
      password: validatePassword(password, "register"),
    };
    const message = firstError(fieldErrors);
    if (message) return NextResponse.json({ error: message, fieldErrors }, { status: 400 });

    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = found[0];
    const expired = user?.resetExpiresAt ? new Date(user.resetExpiresAt).getTime() < Date.now() : true;
    if (!user || !user.resetCode || expired || user.resetCode.toUpperCase() !== String(body.code).trim().toUpperCase()) {
      return NextResponse.json({ error: "Code is invalid or has expired", fieldErrors: { code: "Invalid code" } }, { status: 400 });
    }

    await db
      .update(users)
      .set({ passwordHash: await hashPassword(password), resetCode: null, resetExpiresAt: null })
      .where(eq(users.id, user.id));

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown step" }, { status: 400 });
}
