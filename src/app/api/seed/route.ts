import { NextResponse } from "next/server";
import { ensureReady } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await ensureReady();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
