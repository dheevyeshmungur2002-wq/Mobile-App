import { NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, complaintUpdates, users } from "@/db/schema";
import { and, asc, eq, inArray, SQL } from "drizzle-orm";
import { validateRating } from "@/lib/validation";
import { ensureReady } from "@/lib/seed";

export const dynamic = "force-dynamic";


export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureReady();
  const { id } = await ctx.params;
  const cid = Number(id);

  const rows = await db
    .select({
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
    })
    .from(complaints)
    .leftJoin(users, eq(users.id, complaints.userId))
    .where(eq(complaints.id, cid))
    .limit(1);

  if (rows.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const timeline = await db
    .select()
    .from(complaintUpdates)
    .where(eq(complaintUpdates.complaintId, cid))
    .orderBy(asc(complaintUpdates.createdAt), asc(complaintUpdates.id));

  return NextResponse.json({
    complaint: rows[0],
    timeline,
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const cid = Number(id);
  const body = await req.json().catch(() => ({}));
  const action = String(body.action ?? "status");
  const actorRole = body.role === "admin" ? "admin" : "student";

  const found = await db.select().from(complaints).where(eq(complaints.id, cid)).limit(1);
  const current = found[0];
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "rating") {
    if (current.userId !== Number(body.userId)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    if (current.status !== "resolved") {
      return NextResponse.json({ error: "You can rate a ticket once it is resolved" }, { status: 400 });
    }
    if (current.rating) return NextResponse.json({ error: "This ticket has already been rated" }, { status: 409 });
    const ratingErr = validateRating(Number(body.rating));
    if (ratingErr) {
      return NextResponse.json({ error: ratingErr, fieldErrors: { rating: ratingErr } }, { status: 400 });
    }
    const updated = await db
      .update(complaints)
      .set({ rating: Number(body.rating), ratingNote: body.note ? String(body.note).slice(0, 300) : null, ratedAt: new Date() })
      .where(eq(complaints.id, cid))
      .returning();
    return NextResponse.json({ complaint: updated[0] });
  }

  if (action === "note") {
    if (current.userId !== Number(body.userId)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    const note = String(body.note ?? "").trim();
    if (note.length < 3) return NextResponse.json({ error: "Message is too short" }, { status: 400 });
    if (note.length > 400) return NextResponse.json({ error: "Keep messages under 400 characters" }, { status: 400 });
    await db.insert(complaintUpdates).values({
      complaintId: cid,
      status: current.status,
      note,
      authorName: String(body.authorName ?? "Student"),
    });
    return NextResponse.json({ ok: true });
  }

  const status = String(body.status ?? "");
  if (!["pending", "in_progress", "resolved", "rejected"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  if (actorRole !== "admin") {
    return NextResponse.json({ error: "Only management can change status" }, { status: 403 });
  }

  const closing = status === "resolved" || status === "rejected";

  const updated = await db
    .update(complaints)
    .set({
      status,
      updatedAt: new Date(),
      assignedTo: body.assignedTo ? String(body.assignedTo).slice(0, 60) : current.assignedTo,
      closedAt: closing ? new Date() : null,
    })
    .where(eq(complaints.id, cid))
    .returning();

  const note = body.note ? String(body.note).trim() : "";
  const autoNote =
    note ||
    (status === "in_progress"
      ? "Ticket accepted and assigned to the maintenance team."
      : status === "resolved"
        ? "Issue resolved and verified by the facilities team."
        : status === "rejected"
          ? "Ticket closed after review. See remarks."
          : "Ticket reopened for review.");

  // One timeline entry per change; the activity feed derives notifications from it.
  await db.insert(complaintUpdates).values({
    complaintId: cid,
    status,
    note: `${autoNote}${body.assignedTo ? ` Assigned to ${body.assignedTo}.` : ""}`,
    authorName: "Management Desk",
  });

  return NextResponse.json({ complaint: updated[0] });
}

export async function POST(req: Request) {
  // Bulk status update from the admin queue.
  const body = await req.json().catch(() => ({}));
  const ids: number[] = Array.isArray(body.ids) ? body.ids.map(Number) : [];
  const status = String(body.status ?? "");
  if (!ids.length || !["pending", "in_progress", "resolved", "rejected"].includes(status)) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }
  await db.update(complaints).set({ status, updatedAt: new Date() }).where(inArray(complaints.id, ids));
  await db.insert(complaintUpdates).values(
    ids.map((cid) => ({
      complaintId: cid,
      status,
      note: String(body.note ?? "Bulk update applied by management."),
      authorName: String(body.authorName ?? "Management Desk"),
    })),
  );
  return NextResponse.json({ ok: true, updated: ids.length });
}
