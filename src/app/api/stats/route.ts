import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const since = new Date();
  since.setDate(since.getDate() - 90);
  since.setHours(0, 0, 0, 0);

  const stats = await db.dailyStats.findMany({
    where: {
      userId: session.user.id,
      date: { gte: since },
    },
    orderBy: { date: "asc" },
    select: { date: true, totalSeconds: true, sessionCount: true },
  });

  // Compute current streak
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const statsByDate = new Map(
    stats.map((s) => [s.date.toISOString().split("T")[0], s])
  );

  let streak = 0;
  const cursor = new Date(today);
  while (true) {
    const key = cursor.toISOString().split("T")[0];
    const day = statsByDate.get(key);
    if (!day || day.sessionCount === 0) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const totalSeconds = stats.reduce((sum, s) => sum + s.totalSeconds, 0);

  return NextResponse.json({ stats, streak, totalSeconds });
}
