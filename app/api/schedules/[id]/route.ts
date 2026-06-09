import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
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

  const schedule = await prisma.processSchedule.findUnique({
    where: { id },
    include: { order: { include: { model: true, schedules: true } } },
  })
  if (!schedule) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const newStart = new Date(body.plannedStart)
  const model = schedule.order.model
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
    await prisma.processSchedule.updateMany({
      where: { orderId: schedule.orderId, stage: slot.stage },
      data: { plannedStart: slot.plannedStart, plannedEnd: slot.plannedEnd },
    })
  }

  const updated = await prisma.processSchedule.findMany({
    where: { orderId: schedule.orderId },
  })
  return NextResponse.json(updated)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const { status, actualStart, actualEnd } = await req.json()

  const updated = await prisma.processSchedule.update({
    where: { id },
    data: {
      status,
      actualStart: actualStart ? new Date(actualStart) : undefined,
      actualEnd: actualEnd ? new Date(actualEnd) : undefined,
    },
  })
  return NextResponse.json(updated)
}
