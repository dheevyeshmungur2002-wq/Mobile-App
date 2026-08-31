import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureReady } from "@/lib/seed";
import { toPublicUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureReady();
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing user" }, { status: 400 });
  const found = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!found[0]) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ user: toPublicUser(found[0]) });
}
