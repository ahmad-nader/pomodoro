import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Railway's deploy healthcheck. Public (no auth) and never cached, so it reflects
// whether this instance can serve requests and reach the database right now.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("Healthcheck: database unreachable", error);
    return NextResponse.json({ status: "error", database: "unreachable" }, { status: 503 });
  }
}
