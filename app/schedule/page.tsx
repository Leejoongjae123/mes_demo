import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { GanttChart } from "@/components/gantt/GanttChart"
import { OrderTable } from "@/components/schedule/OrderTable"
import { KpiCheckPanel } from "@/components/kpi/KpiCheckPanel"
import Link from "next/link"

export default async function SchedulePage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const orders = await prisma.order.findMany({
    include: {
      model: true,
      schedules: { orderBy: { plannedStart: "asc" } },
    },
    orderBy: { dueDate: "asc" },
  })

  const serialized = orders.map((o) => ({
    ...o,
    dueDate: o.dueDate.toISOString(),
    createdAt: o.createdAt.toISOString(),
    schedules: o.schedules.map((s) => ({
      ...s,
      plannedStart: s.plannedStart.toISOString(),
      plannedEnd: s.plannedEnd.toISOString(),
      actualStart: s.actualStart?.toISOString() ?? null,
      actualEnd: s.actualEnd?.toISOString() ?? null,
    })),
  }))

  const delayedCount = orders.filter(
    (o) => o.dueDate < new Date() && o.status !== "COMPLETED"
  ).length

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">생산계획</h1>
          {delayedCount > 0 && (
            <p className="text-sm text-red-500 mt-0.5">⚠ 납기 지연 위험 {delayedCount}건</p>
          )}
        </div>
        <div className="flex gap-2">
          <Link
            href="/schedule/new"
            className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
          >
            + 신규 주문 등록
          </Link>
        </div>
      </div>

      <GanttChart orders={serialized} />
      <KpiCheckPanel orders={serialized} />

      <div>
        <h2 className="font-semibold text-gray-700 mb-2">주문 목록 ({orders.length}건)</h2>
        <OrderTable orders={serialized} />
      </div>
    </div>
  )
}
