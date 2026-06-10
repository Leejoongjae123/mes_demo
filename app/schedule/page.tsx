import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { orders as allOrders, processSchedules, productModels } from "@/lib/dummy-data"
import { GanttChart } from "@/components/gantt/GanttChart"
import { KpiCheckPanel } from "@/components/kpi/KpiCheckPanel"
import { StageOrderPanel } from "@/components/schedule/StageOrderPanel"
import Link from "next/link"
import { Button } from "@heroui/react"

export default async function SchedulePage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const orders = [...allOrders]
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
    .map((o) => ({
      ...o,
      model: productModels.find((m) => m.id === o.modelId) ?? { id: "", code: "N/A", name: "N/A", category: "", assemblyHours: 0 },
      schedules: processSchedules
        .filter((s) => s.orderId === o.id)
        .sort((a, b) => a.plannedStart.getTime() - b.plannedStart.getTime()),
    }))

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
    <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 22 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em", lineHeight: 1.2 }}>
            생산계획
          </h1>
          {delayedCount > 0 ? (
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              marginTop: 6, padding: "4px 10px",
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.2)",
              borderRadius: 20,
            }}>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                <path d="M8 3v5.5M8 11.5v1" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round"/>
                <circle cx="8" cy="8" r="6.5" stroke="#DC2626" strokeWidth="1.3"/>
              </svg>
              <span style={{ fontSize: 11, fontWeight: 600, color: "#DC2626" }}>
                납기 지연 위험 {delayedCount}건
              </span>
            </div>
          ) : (
            <p style={{ fontSize: 12, color: "var(--text-4)", marginTop: 4 }}>
              {orders.length}개 주문 관리 중
            </p>
          )}
        </div>
        <Link href="/schedule/new" style={{ textDecoration: "none" }}>
          <Button
            style={{
              background: "linear-gradient(135deg, #3B82F6, #1D4ED8)",
              color: "white", padding: "9px 18px",
              borderRadius: 8, fontSize: 13, fontWeight: 600,
              border: "none", cursor: "pointer",
              boxShadow: "0 4px 12px rgba(59,130,246,0.3)",
              letterSpacing: "-0.01em",
              display: "flex", alignItems: "center", gap: 6,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M8 2v12M2 8h12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            신규 주문 등록
          </Button>
        </Link>
      </div>

      {/* Gantt chart */}
      <GanttChart orders={serialized} />

      {/* Split view: Left = stage tables, Right = KPI panel */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 18, alignItems: "start" }}>
        {/* Left: stage order tables */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-1)" }}>공정별 주문 현황</span>
            <span style={{ fontSize: 11, color: "var(--text-4)", background: "var(--border-subtle)", padding: "2px 8px", borderRadius: 10 }}>
              {orders.length}건
            </span>
          </div>
          <StageOrderPanel orders={serialized} />
        </div>

        {/* Right: KPI + stats */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-1)" }}>KPI 및 공정 현황</span>
          </div>
          <KpiCheckPanel orders={serialized} />
        </div>
      </div>
    </div>
  )
}
