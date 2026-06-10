import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { processSchedules, orders, productModels } from "@/lib/dummy-data"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const result = processSchedules
    .map((s) => {
      const order = orders.find((o) => o.id === s.orderId)
      const model = order ? productModels.find((m) => m.id === order.modelId) ?? null : null
      return { ...s, order: order ? { ...order, model } : null }
    })
    .sort((a, b) => a.plannedStart.getTime() - b.plannedStart.getTime())

  return NextResponse.json(result)
}
