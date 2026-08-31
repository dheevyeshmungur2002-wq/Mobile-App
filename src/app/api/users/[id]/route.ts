import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, toPublicUser, verifyPassword } from "@/lib/auth";
import { firstError, validateEmail, validateName, validatePassword, validatePhone } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: "Missing user" }, { status: 400 });

  const name = String(body.name ?? "");
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "");
  const currentPassword = String(body.currentPassword ?? "");

  const errors = {
    name: validateName(name),
    email: validateEmail(email),
    phone: validatePhone(phone),
  };
  const message = firstError(errors);
  if (message) return NextResponse.json({ error: message, fieldErrors: errors }, { status: 400 });

  const found = await db.select().from(users).where(eq(users.id, id)).limit(1);
  const user = found[0];
  if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });

  const changesPassword = Boolean(body.newPassword);
  if (changesPassword) {
    const ok = await verifyPassword(currentPassword, user.passwordHash ?? "");
    if (!ok) {
      return NextResponse.json(
        { error: "Current password is incorrect", fieldErrors: { currentPassword: "Incorrect password" } },
        { status: 400 },
      );
    }
    const pwErr = validatePasswordStrong(String(body.newPassword));
    if (pwErr) return NextResponse.json({ error: pwErr, fieldErrors: { newPassword: pwErr } }, { status: 400 });
  }

  const clash = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (clash.length && clash[0].id !== id) {
    return NextResponse.json(
      { error: "Email already in use", fieldErrors: { email: "Email is taken" } },
      { status: 409 },
    );
  }

  const updated = await db
    .update(users)
    .set({
      name: name.trim(),
      email,
      phone: phone.trim() || null,
      department: body.department ? String(body.department) : user.department,
      notifyEmail: typeof body.notifyEmail === "boolean" ? body.notifyEmail : user.notifyEmail,
      ...(changesPassword ? { passwordHash: await hashPassword(String(body.newPassword)) } : {}),
    })
    .where(eq(users.id, id))
    .returning();

  return NextResponse.json({ user: toPublicUser(updated[0]) });
}

function validatePasswordStrong(pw: string) {
  if (!pw) return null;
  if (pw.length < 8) return "New password needs 8+ characters";
  if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw)) return "Mix upper and lower case letters";
  if (!/[0-9]/.test(pw) || !/[^A-Za-z0-9]/.test(pw)) return "Add a number and a symbol";
  return null;
}
