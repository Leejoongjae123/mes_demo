import { NextRequest, NextResponse } from "next/server"
import { orders, productModels, processSchedules, generateId } from "@/lib/dummy-data"
import { scheduleBackward } from "@/lib/scheduler/backward"
import { scheduleForward } from "@/lib/scheduler/forward"
import { findConflicts } from "@/lib/scheduler/conflict"

export async function GET() {
  const result = orders
    .map((o) => ({
      ...o,
      model: productModels.find((m) => m.id === o.modelId) ?? null,
      schedules: processSchedules.filter((s) => s.orderId === o.id),
    }))
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())

  return NextResponse.json(result)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { modelId, quantity, dueDate, isUrgent, bufferDays, shiftHoursPerDay, earliestStart } = body

  const model = productModels.find((m) => m.id === modelId)
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 })

  const orderNo = `ORD-${new Date().getFullYear()}-${String(orders.length + 1).padStart(3, "0")}`

  const input = {
    orderId: "",
    modelAssemblyHours: model.assemblyHours,
    dueDate: new Date(dueDate),
    isUrgent: Boolean(isUrgent),
    bufferDays: typeof bufferDays === "number" ? bufferDays : 0,
    shiftHoursPerDay: typeof shiftHoursPerDay === "number" ? shiftHoursPerDay : 8,
    earliestStart: earliestStart ? new Date(earliestStart) : undefined,
  }

  const slots = isUrgent
    ? scheduleForward({ ...input, startDate: input.earliestStart })
    : scheduleBackward(input)
  const conflicts = await findConflicts(slots)

  if (conflicts.length > 0) {
    return NextResponse.json({ conflicts, slots, preview: true }, { status: 200 })
  }

  const order = {
    id: generateId(),
    orderNo,
    modelId,
    quantity: Number(quantity),
    dueDate: new Date(dueDate),
    isUrgent: Boolean(isUrgent),
    status: isUrgent ? "URGENT" : "PENDING",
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

  return NextResponse.json(
    { ...order, model, schedules: newSchedules },
    { status: 201 },
  )
}
