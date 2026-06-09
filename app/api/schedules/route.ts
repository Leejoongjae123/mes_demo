import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const schedules = await prisma.processSchedule.findMany({
    include: { order: { include: { model: true } } },
    orderBy: { plannedStart: "asc" },
  })
  return NextResponse.json(schedules)
}
