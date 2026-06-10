import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { orders, productModels, processSchedules } from "@/lib/dummy-data"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params
  const order = orders.find((o) => o.id === id)
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const model = productModels.find((m) => m.id === order.modelId) ?? null
  const schedules = processSchedules
    .filter((s) => s.orderId === id)
    .sort((a, b) => a.plannedStart.getTime() - b.plannedStart.getTime())
  return NextResponse.json({ ...order, model, schedules })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  const body = await req.json()
  const idx = orders.findIndex((o) => o.id === id)
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (body.status) orders[idx].status = body.status
  if (body.dueDate) orders[idx].dueDate = new Date(body.dueDate)
  const order = orders[idx]
  const model = productModels.find((m) => m.id === order.modelId) ?? null
  const schedules = processSchedules.filter((s) => s.orderId === id)
  return NextResponse.json({ ...order, model, schedules })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  const idx = orders.findIndex((o) => o.id === id)
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 })
  orders.splice(idx, 1)
  // Remove associated schedules
  for (let i = processSchedules.length - 1; i >= 0; i--) {
    if (processSchedules[i].orderId === id) processSchedules.splice(i, 1)
  }
  return NextResponse.json({ ok: true })
}
