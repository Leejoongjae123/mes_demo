import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createScheduleExcel } from "@/lib/excel/export"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const schedules = await prisma.processSchedule.findMany({
    include: { order: { include: { model: true } } },
    orderBy: [{ order: { dueDate: "asc" } }, { plannedStart: "asc" }],
  })

  const rows = schedules.map((s) => ({
    orderNo: s.order.orderNo,
    modelCode: s.order.model.code,
    stage: s.stage,
    plannedStart: s.plannedStart,
    plannedEnd: s.plannedEnd,
    dueDate: s.order.dueDate,
    status: s.status,
  }))

  const buffer = createScheduleExcel(rows)
  const filename = `schedule-${new Date().toISOString().slice(0, 10)}.xlsx`

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
