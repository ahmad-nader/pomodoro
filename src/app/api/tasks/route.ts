import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { TASK_SELECT } from "@/lib/dashboard-data";

const CreateTaskSchema = z.object({
  title: z.string().min(1).max(200),
  expectedPomodoros: z.number().int().min(1).max(20),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const tasks = await db.task.findMany({
    where: { userId: session.user.id, createdAt: { gte: today, lt: tomorrow } },
    orderBy: { createdAt: "asc" },
    select: TASK_SELECT,
  });

  return NextResponse.json(tasks);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json() as unknown;
  const parsed = CreateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const task = await db.task.create({
    data: {
      userId: session.user.id,
      title: parsed.data.title,
      expectedPomodoros: parsed.data.expectedPomodoros,
    },
    select: TASK_SELECT,
  });

  return NextResponse.json(task, { status: 201 });
}
