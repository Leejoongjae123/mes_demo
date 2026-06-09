import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { scheduleBackward } from "@/lib/scheduler/backward"
import { scheduleForward } from "@/lib/scheduler/forward"
import { findConflicts } from "@/lib/scheduler/conflict"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orders = await prisma.order.findMany({
    include: { model: true, schedules: true },
    orderBy: { dueDate: "asc" },
  })
  return NextResponse.json(orders)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json()
  const { modelId, quantity, dueDate, isUrgent } = body

  const model = await prisma.productModel.findUnique({ where: { id: modelId } })
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 })

  const count = await prisma.order.count()
  const orderNo = `ORD-${new Date().getFullYear()}-${String(count + 1).padStart(3, "0")}`

  const input = {
    orderId: "",
    modelAssemblyHours: model.assemblyHours,
    dueDate: new Date(dueDate),
    isUrgent: Boolean(isUrgent),
  }

  const slots = isUrgent ? scheduleForward(input) : scheduleBackward(input)
  const conflicts = await findConflicts(slots)

  if (conflicts.length > 0) {
    return NextResponse.json({ conflicts, slots, preview: true }, { status: 200 })
  }

  const order = await prisma.order.create({
    data: {
      orderNo,
      modelId,
      quantity: Number(quantity),
      dueDate: new Date(dueDate),
      isUrgent: Boolean(isUrgent),
      status: isUrgent ? "URGENT" : "PENDING",
      schedules: {
        create: slots.map((s) => ({
          stage: s.stage,
          plannedStart: s.plannedStart,
          plannedEnd: s.plannedEnd,
          status: "PENDING",
        })),
      },
    },
    include: { model: true, schedules: true },
  })

  return NextResponse.json(order, { status: 201 })
}
