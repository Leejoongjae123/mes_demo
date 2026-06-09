import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { KpiCard } from "@/components/dashboard/KpiCard"
import { LoadChart } from "@/components/dashboard/LoadChart"
import { OrderFeed } from "@/components/dashboard/OrderFeed"
import { addBusinessDays } from "@/lib/scheduler/businessDays"

export default async function DashboardPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const role = (session.user as { role?: string })?.role

  // 현장작업자는 공정뷰로 리다이렉트
  const stageMap: Record<string, string> = {
    WORKER_CORE: "core",
    WORKER_TANK: "tank",
    WORKER_ASM: "assembly",
  }
  if (role && stageMap[role]) {
    redirect(`/process/${stageMap[role]}`)
  }

  const now = new Date()
  now.setHours(0, 0, 0, 0)

  const [totalOrders, urgentOrders, delayedOrders, completedOrders, recentOrders, schedules] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { isUrgent: true, status: { not: "COMPLETED" } } }),
      prisma.order.count({ where: { dueDate: { lt: now }, status: { not: "COMPLETED" } } }),
      prisma.order.count({ where: { status: "COMPLETED" } }),
      prisma.order.findMany({
        take: 10,
        include: { model: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.processSchedule.findMany({
        where: {
          status: { not: "COMPLETED" },
          plannedStart: { lte: addBusinessDays(now, 14) },
          plannedEnd: { gte: now },
        },
      }),
    ])

  // 일별 부하 계산 (14 영업일)
  const loadData = Array.from({ length: 14 }, (_, i) => {
    const d = addBusinessDays(now, i)
    const dateStr = `${d.getMonth() + 1}/${d.getDate()}`
    const count = (stage: string) =>
      schedules.filter(
        (s) =>
          s.stage === stage &&
          s.plannedStart <= d &&
          s.plannedEnd >= d
      ).length
    return { date: dateStr, CORE: count("CORE"), TANK: count("TANK"), ASSEMBLY: count("ASSEMBLY") }
  })

  const serializedOrders = recentOrders.map((o) => ({
    ...o,
    dueDate: o.dueDate.toISOString(),
    createdAt: o.createdAt.toISOString(),
  }))

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-bold text-gray-900">대시보드</h1>

      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="전체 주문" value={totalOrders} sub="건" accent="blue" />
        <KpiCard label="긴급 주문" value={urgentOrders} sub="진행 중" accent="orange" />
        <KpiCard label="납기 위험" value={delayedOrders} sub="건" accent="red" />
        <KpiCard label="완료" value={completedOrders} sub="건" accent="green" />
      </div>

      <LoadChart data={loadData} />
      <OrderFeed orders={serializedOrders} />
    </div>
  )
}
