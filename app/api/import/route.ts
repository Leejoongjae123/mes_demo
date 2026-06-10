import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { orders, productModels, bomItems, processSchedules, generateId } from "@/lib/dummy-data"
import { parseOrdersExcel, parseBomExcel, parseModelsExcel } from "@/lib/excel/import"
import { scheduleBackward } from "@/lib/scheduler/backward"

export async function POST(req: NextRequest) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const formData = await req.formData()
  const type = formData.get("type") as string
  const file = formData.get("file") as File
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 })

  const buffer = await file.arrayBuffer()
  let created = 0

  if (type === "orders") {
    const rows = parseOrdersExcel(buffer)
    for (const row of rows) {
      const model = productModels.find((m) => m.code === row.modelCode)
      if (!model) continue
      const existing = orders.find((o) => o.orderNo === row.orderNo)
      if (existing) continue

      const slots = scheduleBackward({
        orderId: "",
        modelAssemblyHours: model.assemblyHours,
        dueDate: new Date(row.dueDate),
        isUrgent: row.isUrgent,
      })

      const order = {
        id: generateId(),
        orderNo: row.orderNo,
        modelId: model.id,
        quantity: row.quantity,
        dueDate: new Date(row.dueDate),
        isUrgent: row.isUrgent,
        status: row.isUrgent ? "URGENT" : "PENDING",
        createdAt: new Date(),
      }
      orders.push(order)

      const newSchedules = slots.map((s) => ({
        id: generateId(),
        orderId: order.id,
        stage: s.stage,
        plannedStart: s.plannedStart,
        plannedEnd: s.plannedEnd,
        actualStart: null,
        actualEnd: null,
        status: "PENDING" as const,
      }))
      processSchedules.push(...newSchedules)
      created++
    }
  } else if (type === "models") {
    const rows = parseModelsExcel(buffer)
    for (const row of rows) {
      const existing = productModels.find((m) => m.code === row.code)
      if (existing) {
        existing.name = row.name
        existing.category = row.category
        existing.assemblyHours = row.assemblyHours
      } else {
        productModels.push({ id: generateId(), ...row })
      }
      created++
    }
  } else if (type === "bom") {
    const rows = parseBomExcel(buffer)
    for (const row of rows) {
      const model = productModels.find((m) => m.code === row.modelCode)
      if (!model) continue
      bomItems.push({
        id: generateId(),
        modelId: model.id,
        partCode: row.partCode,
        partName: row.partName,
        quantity: row.quantity,
      })
      created++
    }
  }

  return NextResponse.json({ ok: true, created })
}
