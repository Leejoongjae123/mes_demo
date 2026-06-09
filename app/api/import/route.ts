import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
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
      const model = await prisma.productModel.findUnique({ where: { code: row.modelCode } })
      if (!model) continue
      const existing = await prisma.order.findUnique({ where: { orderNo: row.orderNo } })
      if (existing) continue

      const slots = scheduleBackward({
        orderId: "",
        modelAssemblyHours: model.assemblyHours,
        dueDate: new Date(row.dueDate),
        isUrgent: row.isUrgent,
      })

      await prisma.order.create({
        data: {
          orderNo: row.orderNo,
          modelId: model.id,
          quantity: row.quantity,
          dueDate: new Date(row.dueDate),
          isUrgent: row.isUrgent,
          status: row.isUrgent ? "URGENT" : "PENDING",
          schedules: {
            create: slots.map((s) => ({
              stage: s.stage,
              plannedStart: s.plannedStart,
              plannedEnd: s.plannedEnd,
              status: "PENDING",
            })),
          },
        },
      })
      created++
    }
  } else if (type === "models") {
    const rows = parseModelsExcel(buffer)
    for (const row of rows) {
      await prisma.productModel.upsert({
        where: { code: row.code },
        update: { name: row.name, category: row.category, assemblyHours: row.assemblyHours },
        create: row,
      })
      created++
    }
  } else if (type === "bom") {
    const rows = parseBomExcel(buffer)
    for (const row of rows) {
      const model = await prisma.productModel.findUnique({ where: { code: row.modelCode } })
      if (!model) continue
      await prisma.bomItem.create({
        data: {
          modelId: model.id,
          partCode: row.partCode,
          partName: row.partName,
          quantity: row.quantity,
        },
      })
      created++
    }
  }

  return NextResponse.json({ ok: true, created })
}
