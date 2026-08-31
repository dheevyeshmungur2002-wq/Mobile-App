import { NextResponse } from "next/server";
import { db } from "@/db";
import { complaints } from "@/db/schema";
import { and, count, eq, SQL } from "drizzle-orm";
import { ensureReady } from "@/lib/seed";
import { SLA_HOURS } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureReady();
  const userId = new URL(req.url).searchParams.get("userId");
  const base: SQL[] = [];
  if (userId) base.push(eq(complaints.userId, Number(userId)));
  const where = base.length ? and(...base) : undefined;

  const rows = await db
    .select({ status: complaints.status, n: count() })
    .from(complaints)
    .where(where)
    .groupBy(complaints.status);

  const stats = { total: 0, pending: 0, in_progress: 0, resolved: 0, rejected: 0, overdue: 0, avgRating: 0 };
  for (const r of rows) {
    stats[r.status as keyof typeof stats] = Number(r.n);
    stats.total += Number(r.n);
  }

  const open = await db
    .select({
      priority: complaints.priority,
      status: complaints.status,
      createdAt: complaints.createdAt,
      rating: complaints.rating,
    })
    .from(complaints)
    .where(where);

  stats.overdue = open.filter((o) => {
    if (o.status !== "pending" && o.status !== "in_progress") return false;
    const window = SLA_HOURS[o.priority] ?? 48;
    return (Date.now() - new Date(o.createdAt).getTime()) / 3_600_000 > window;
  }).length;

  const rated = open.map((o) => o.rating).filter((r): r is number => typeof r === "number" && r > 0);
  stats.avgRating = rated.length ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10 : 0;

  return NextResponse.json({ stats });
}
