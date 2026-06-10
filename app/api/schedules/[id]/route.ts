import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { processSchedules, orders, productModels } from "@/lib/dummy-data"
import { addBusinessDays } from "@/lib/scheduler/businessDays"
import { findConflicts } from "@/lib/scheduler/conflict"
import type { ProcessStage, ScheduleSlot } from "@/lib/scheduler/types"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const body = await req.json()

  const schedule = processSchedules.find((s) => s.id === id)
  if (!schedule) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const order = orders.find((o) => o.id === schedule.orderId)
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })

  const model = productModels.find((m) => m.id === order.modelId)
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 })

  const newStart = new Date(body.plannedStart)
  const assemblyDays = Math.ceil(model.assemblyHours / 8)

  const stageDays: Record<ProcessStage, number> = {
    CORE: 2,
    TANK: 2,
    ASSEMBLY: assemblyDays,
  }
  const days = stageDays[schedule.stage as ProcessStage]
  const newEnd = addBusinessDays(newStart, days - 1)

  const stageOrder: ProcessStage[] = ["CORE", "TANK", "ASSEMBLY"]
  const currentIdx = stageOrder.indexOf(schedule.stage as ProcessStage)
  const updatedSlots: ScheduleSlot[] = []

  let cursor = newEnd
  for (let i = currentIdx; i < stageOrder.length; i++) {
    const stage = stageOrder[i]
    const d = stageDays[stage]
    const start = i === currentIdx ? newStart : addBusinessDays(cursor, 1)
    const end = addBusinessDays(start, d - 1)
    updatedSlots.push({ stage, plannedStart: start, plannedEnd: end, status: "PENDING" })
    cursor = end
  }

  const conflicts = await findConflicts(updatedSlots, schedule.orderId)
  if (conflicts.length > 0) {
    return NextResponse.json({ conflicts, warning: true }, { status: 200 })
  }

  for (const slot of updatedSlots) {
    const existing = processSchedules.find(
      (s) => s.orderId === schedule.orderId && s.stage === slot.stage
    )
    if (existing) {
      existing.plannedStart = slot.plannedStart
      existing.plannedEnd = slot.plannedEnd
    }
  }

  const updated = processSchedules.filter((s) => s.orderId === schedule.orderId)
  return NextResponse.json(updated)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const { status, actualStart, actualEnd } = await req.json()

  const schedule = processSchedules.find((s) => s.id === id)
  if (!schedule) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (status) schedule.status = status
  if (actualStart) schedule.actualStart = new Date(actualStart)
  if (actualEnd) schedule.actualEnd = new Date(actualEnd)

  return NextResponse.json(schedule)
}
