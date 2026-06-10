import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { orders, processSchedules, productModels } from "@/lib/dummy-data"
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

  const totalOrders = orders.length
  const urgentOrders = orders.filter((o) => o.isUrgent && o.status !== "COMPLETED").length
  const delayedOrders = orders.filter((o) => o.dueDate < now && o.status !== "COMPLETED").length
  const completedOrders = orders.filter((o) => o.status === "COMPLETED").length

  const recentOrders = [...orders]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 10)
    .map((o) => ({
      ...o,
      model: productModels.find((m) => m.id === o.modelId) ?? { id: "", code: "N/A", name: "", category: "", assemblyHours: 0 },
    }))

  const deadline = addBusinessDays(now, 14)
  const schedules = processSchedules.filter(
    (s) => s.status !== "COMPLETED" && s.plannedStart <= deadline && s.plannedEnd >= now
  )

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

  const today = new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" })

  return (
    <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 22 }}>
      {/* Page header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em", lineHeight: 1.2 }}>
            대시보드
          </h1>
          <p style={{ fontSize: 12, color: "var(--text-4)", marginTop: 4 }}>{today}</p>
        </div>
        <div style={{
          padding: "6px 12px",
          background: "linear-gradient(135deg, #F0FDF4, #DCFCE7)",
          border: "1px solid rgba(34,197,94,0.2)",
          borderRadius: 20,
          display: "flex", alignItems: "center", gap: 6,
        }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#10B981", boxShadow: "0 0 6px rgba(16,185,129,0.6)" }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: "#15803D" }}>시스템 정상</span>
        </div>
      </div>

      {/* KPI grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
        <KpiCard label="전체 주문" value={totalOrders} sub="누적 등록" accent="blue" />
        <KpiCard label="긴급 주문" value={urgentOrders} sub="진행 중" accent="orange" />
        <KpiCard label="납기 위험" value={delayedOrders} sub="지연 발생" accent="red" />
        <KpiCard label="완료" value={completedOrders} sub="처리 완료" accent="green" />
      </div>

      <LoadChart data={loadData} />
      <OrderFeed orders={serializedOrders} />
    </div>
  )
}
