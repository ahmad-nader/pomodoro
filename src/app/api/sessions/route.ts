import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SETTING_DEFAULTS } from "@/lib/dashboard-data";

const SessionSchema = z.object({
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime(),
  durationSeconds: z.number().int().positive(),
  label: z.string().optional(),
  isStopwatch: z.boolean().optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json() as unknown;
  const parsed = SessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { startedAt, endedAt, durationSeconds, label, isStopwatch } = parsed.data;
  const date = new Date(startedAt);
  date.setHours(0, 0, 0, 0);

  // Every session adds its time, but a stopwatch session only counts as a session once it
  // reaches the user's Pomodoro length; a completed Pomodoro always counts.
  let countsAsSession = true;
  if (isStopwatch) {
    const settings = await db.userSettings.findUnique({
      where: { userId: session.user.id },
      select: { pomodoroDuration: true },
    });
    const pomodoroDuration = settings?.pomodoroDuration ?? SETTING_DEFAULTS.pomodoroDuration;
    countsAsSession = durationSeconds >= pomodoroDuration;
  }
  const sessionIncrement = countsAsSession ? 1 : 0;

  const [workSession] = await db.$transaction([
    db.workSession.create({
      data: {
        userId: session.user.id,
        startedAt: new Date(startedAt),
        endedAt: new Date(endedAt),
        durationSeconds,
        label,
        completed: true,
      },
    }),
    db.$executeRaw`
      INSERT INTO "DailyStats" ("id", "userId", "date", "totalSeconds", "sessionCount", "createdAt", "updatedAt")
      VALUES (gen_random_uuid()::text, ${session.user.id}, ${date}, ${durationSeconds}, ${sessionIncrement}, NOW(), NOW())
      ON CONFLICT ("userId", "date") DO UPDATE SET
        "totalSeconds" = "DailyStats"."totalSeconds" + EXCLUDED."totalSeconds",
        "sessionCount" = "DailyStats"."sessionCount" + EXCLUDED."sessionCount",
        "updatedAt" = NOW()
    `,
  ]);

  return NextResponse.json(workSession, { status: 201 });
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sessions = await db.workSession.findMany({
    where: { userId: session.user.id },
    orderBy: { startedAt: "desc" },
    take: 50,
  });

  return NextResponse.json(sessions);
}
