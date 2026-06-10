import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { processSchedules, orders, productModels } from "@/lib/dummy-data"
import { createScheduleExcel } from "@/lib/excel/export"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const sorted = [...processSchedules]
    .map((s) => {
      const order = orders.find((o) => o.id === s.orderId)
      const model = order ? productModels.find((m) => m.id === order.modelId) : null
      return { s, order, model }
    })
    .filter((x) => x.order && x.model)
    .sort((a, b) => {
      const dueDiff = a.order!.dueDate.getTime() - b.order!.dueDate.getTime()
      if (dueDiff !== 0) return dueDiff
      return a.s.plannedStart.getTime() - b.s.plannedStart.getTime()
    })

  const rows = sorted.map(({ s, order, model }) => ({
    orderNo: order!.orderNo,
    modelCode: model!.code,
    stage: s.stage,
    plannedStart: s.plannedStart,
    plannedEnd: s.plannedEnd,
    dueDate: order!.dueDate,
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
