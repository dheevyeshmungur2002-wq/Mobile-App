import { NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, complaintUpdates } from "@/db/schema";
import { and, desc, eq, inArray, notInArray, SQL } from "drizzle-orm";
import { ensureReady } from "@/lib/seed";

export const dynamic = "force-dynamic";

/** Staff-authored timeline entries. Everything else is student-authored. */
const STAFF = ["Management Desk", "Facility Admin"];

/**
 * Activity feed: students receive staff updates on their own tickets,
 * management receives new tickets and student messages.
 */
export async function GET(req: Request) {
  await ensureReady();
  const url = new URL(req.url);
  const userId = Number(url.searchParams.get("userId"));
  const role = url.searchParams.get("role") ?? "student";
  if (!userId) return NextResponse.json({ error: "Missing user" }, { status: 400 });

  const mine = await db.select({ id: complaints.id }).from(complaints).where(eq(complaints.userId, userId));
  const ids = mine.map((m) => m.id);

  let where: SQL;
  if (role === "admin") {
    where = notInArray(complaintUpdates.authorName, STAFF);
  } else {
    if (ids.length === 0) return NextResponse.json({ notifications: [], unread: 0 });
    where = and(inArray(complaintUpdates.complaintId, ids), inArray(complaintUpdates.authorName, STAFF)) as SQL;
  }

  const rows = await db
    .select({
      id: complaintUpdates.id,
      complaintId: complaintUpdates.complaintId,
      status: complaintUpdates.status,
      note: complaintUpdates.note,
      createdAt: complaintUpdates.createdAt,
      read: complaintUpdates.read,
      title: complaints.title,
    })
    .from(complaintUpdates)
    .leftJoin(complaints, eq(complaints.id, complaintUpdates.complaintId))
    .where(where)
    .orderBy(desc(complaintUpdates.createdAt), desc(complaintUpdates.id))
    .limit(40);

  const notifications = rows.map((r) => ({
    id: r.id,
    complaintId: r.complaintId,
    title: r.title ?? "Complaint",
    body: r.note,
    status: r.status,
    createdAt: r.createdAt,
    read: Boolean(r.read),
  }));

  return NextResponse.json({ notifications, unread: notifications.filter((n) => !n.read).length });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const ids: number[] = Array.isArray(body.ids) ? body.ids.map(Number).filter(Boolean) : [];
  if (!ids.length) return NextResponse.json({ ok: false });
  await db.update(complaintUpdates).set({ read: true }).where(inArray(complaintUpdates.id, ids));
  return NextResponse.json({ ok: true });
}
