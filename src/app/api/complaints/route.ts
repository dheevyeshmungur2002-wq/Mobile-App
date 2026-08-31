import { NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, complaintUpdates, users } from "@/db/schema";
import { and, desc, eq, ilike, inArray, or, SQL } from "drizzle-orm";
import { ensureReady } from "@/lib/seed";
import { firstError, validateComplaint } from "@/lib/validation";

export const dynamic = "force-dynamic";

const SELECT = {
  id: complaints.id,
  userId: complaints.userId,
  title: complaints.title,
  description: complaints.description,
  category: complaints.category,
  location: complaints.location,
  priority: complaints.priority,
  status: complaints.status,
  imageUrl: complaints.imageUrl,
  assignedTo: complaints.assignedTo,
  rating: complaints.rating,
  ratingNote: complaints.ratingNote,
  createdAt: complaints.createdAt,
  updatedAt: complaints.updatedAt,
  studentName: users.name,
  studentDept: users.department,
};

export async function GET(req: Request) {
  await ensureReady();
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const category = url.searchParams.get("category");
  const userId = url.searchParams.get("userId");
  const q = url.searchParams.get("q");
  const sort = url.searchParams.get("sort") ?? "recent";

  const conds: SQL[] = [];
  if (status && status !== "all") conds.push(eq(complaints.status, status));
  if (category && category !== "all") conds.push(eq(complaints.category, category));
  if (userId) conds.push(eq(complaints.userId, Number(userId)));
  if (q) {
    const like = `%${q}%`;
    const m = or(
      ilike(complaints.title, like),
      ilike(complaints.description, like),
      ilike(complaints.location, like),
    );
    if (m) conds.push(m);
  }

  const rows = await db
    .select(SELECT)
    .from(complaints)
    .leftJoin(users, eq(users.id, complaints.userId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(complaints.createdAt));

  const rank: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
  if (sort === "priority") rows.sort((a, b) => rank[b.priority] - rank[a.priority]);
  if (sort === "updated") rows.sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));

  return NextResponse.json({ complaints: rows });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { userId, title, description, category, location, priority, imageUrl, authorName } = body ?? {};
  if (!userId) return NextResponse.json({ error: "You must be signed in" }, { status: 401 });

  const fieldErrors = validateComplaint({
    title: String(title ?? ""),
    description: String(description ?? ""),
    category: String(category ?? ""),
    location: String(location ?? ""),
    priority: String(priority ?? "medium"),
  });
  const message = firstError(fieldErrors);
  if (message) return NextResponse.json({ error: message, fieldErrors }, { status: 400 });

  const created = await db
    .insert(complaints)
    .values({
      userId: Number(userId),
      title: String(title).trim(),
      description: String(description).trim(),
      category: String(category),
      location: String(location).trim(),
      priority: String(priority ?? "medium"),
      imageUrl: imageUrl ? String(imageUrl) : null,
    })
    .returning();

  await db.insert(complaintUpdates).values({
    complaintId: created[0].id,
    status: "pending",
    note: "Complaint submitted. Ticket queued for assignment.",
    authorName: String(authorName ?? "Student"),
  });

  return NextResponse.json({ complaint: created[0] }, { status: 201 });
}

export async function DELETE(req: Request) {
  const userId = Number(new URL(req.url).searchParams.get("userId"));
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!userId || !id) return NextResponse.json({ error: "Missing params" }, { status: 400 });

  const found = await db.select({ id: complaints.id, userId: complaints.userId, status: complaints.status }).from(complaints).where(eq(complaints.id, id)).limit(1);
  const c = found[0];
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (c.userId !== userId) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  if (c.status !== "pending") {
    return NextResponse.json({ error: "Only pending tickets can be withdrawn" }, { status: 400 });
  }

  await db.delete(complaints).where(eq(complaints.id, id));
  await db.delete(complaintUpdates).where(inArray(complaintUpdates.complaintId, [id]));
  return NextResponse.json({ ok: true });
}
