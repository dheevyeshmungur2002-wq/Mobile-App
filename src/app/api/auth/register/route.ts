import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureReady } from "@/lib/seed";
import { hashPassword, toPublicUser } from "@/lib/auth";
import {
  firstError,
  validateAdminCode,
  validateConfirm,
  validateDepartment,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  validateStudentId,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  await ensureReady();
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "");
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const confirm = String(body.confirm ?? "");
  const role = body.role === "admin" ? "admin" : "student";
  const department = String(body.department ?? "");
  const studentId = String(body.studentId ?? "");
  const phone = String(body.phone ?? "");
  const adminCode = String(body.adminCode ?? "");

  const fieldErrors = {
    name: validateName(name),
    email: validateEmail(email),
    password: validatePassword(password, "register"),
    confirm: validateConfirm(password, confirm),
    department: validateDepartment(department, role),
    studentId: validateStudentId(studentId, role),
    phone: validatePhone(phone),
    adminCode: validateAdminCode(adminCode, role),
  };
  const message = firstError(fieldErrors);
  if (message) {
    return NextResponse.json({ error: message, fieldErrors }, { status: 400 });
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return NextResponse.json(
      { error: "An account with this email already exists", fieldErrors: { email: "Email is already registered" } },
      { status: 409 },
    );
  }

  const created = await db
    .insert(users)
    .values({
      name: name.trim(),
      email,
      passwordHash: await hashPassword(password),
      role,
      department: department.trim() || (role === "admin" ? "Facilities Management" : null),
      studentId: role === "student" ? studentId.trim().toUpperCase() : null,
      phone: phone.trim() || null,
    })
    .returning();

  return NextResponse.json({ user: toPublicUser(created[0]) }, { status: 201 });
}
