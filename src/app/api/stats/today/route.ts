import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  await db.$transaction([
    db.dailyStats.deleteMany({
      where: { userId, date: { gte: today, lt: tomorrow } },
    }),
    db.workSession.deleteMany({
      where: { userId, startedAt: { gte: today, lt: tomorrow } },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
