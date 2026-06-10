import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { processSchedules, orders, productModels } from "@/lib/dummy-data"
import { TodayTaskList } from "@/components/process/TodayTaskList"

const STAGE_MAP: Record<string, string> = { core: "CORE", tank: "TANK", assembly: "ASSEMBLY" }
const STAGE_LABELS: Record<string, string> = { core: "코어", tank: "탱크", assembly: "조립" }
const ROLE_STAGE_MAP: Record<string, string> = {
  WORKER_CORE: "core", WORKER_TANK: "tank", WORKER_ASM: "assembly",
}

export default async function ProcessPage({
  params,
}: {
  params: Promise<{ stage: string }>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const { stage } = await params
  const dbStage = STAGE_MAP[stage]
  if (!dbStage) redirect("/dashboard")

  const role = (session.user as { role?: string })?.role ?? ""
  if (role.startsWith("WORKER_") && ROLE_STAGE_MAP[role] !== stage) {
    redirect(`/process/${ROLE_STAGE_MAP[role]}`)
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const schedules = processSchedules
    .filter(
      (s) =>
        s.stage === dbStage &&
        (s.status === "PENDING" || s.status === "IN_PROGRESS") &&
        s.plannedStart <= tomorrow &&
        s.plannedEnd >= today
    )
    .map((s) => {
      const order = orders.find((o) => o.id === s.orderId)
      const model = order ? productModels.find((m) => m.id === order.modelId) : null
      return { s, order, model }
    })
    .filter((x) => x.order && x.model)
    .sort((a, b) => {
      // Urgent first, then by plannedStart
      if (a.order!.isUrgent !== b.order!.isUrgent) return a.order!.isUrgent ? -1 : 1
      return a.s.plannedStart.getTime() - b.s.plannedStart.getTime()
    })

  const tasks = schedules.map(({ s, order, model }) => ({
    id: s.id,
    orderNo: order!.orderNo,
    modelCode: model!.code,
    modelName: model!.name,
    quantity: order!.quantity,
    plannedStart: s.plannedStart.toISOString(),
    plannedEnd: s.plannedEnd.toISOString(),
    status: s.status,
    isUrgent: order!.isUrgent,
  }))

  const completedToday = processSchedules.filter(
    (s) =>
      s.stage === dbStage &&
      s.status === "COMPLETED" &&
      s.actualEnd != null &&
      s.actualEnd >= today &&
      s.actualEnd < tomorrow
  ).length

  const dateStr = today.toLocaleDateString("ko-KR", {
    year: "numeric", month: "long", day: "numeric", weekday: "long",
  })

  return (
    <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 22 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em", lineHeight: 1.2 }}>
            {STAGE_LABELS[stage]} 공정
          </h1>
          <p style={{ fontSize: 12, color: "var(--text-4)", marginTop: 4 }}>{dateStr}</p>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: "flex", gap: 12 }}>
        <div style={{
          padding: "12px 18px",
          background: "linear-gradient(135deg, #EFF6FF, #DBEAFE)",
          border: "1px solid rgba(59,130,246,0.2)",
          borderRadius: 10,
          display: "flex", alignItems: "center", gap: 10,
          boxShadow: "var(--shadow-sm)",
        }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(59,130,246,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1.5" y="3" width="13" height="11.5" rx="1.5" stroke="#2563EB" strokeWidth="1.4"/>
              <path d="M1.5 6.5H14.5" stroke="#2563EB" strokeWidth="1.4"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#1D4ED8", letterSpacing: "-0.03em", lineHeight: 1 }}>{tasks.length}</div>
            <div style={{ fontSize: 11, color: "#3B82F6", marginTop: 2 }}>오늘 작업</div>
          </div>
        </div>
        <div style={{
          padding: "12px 18px",
          background: "linear-gradient(135deg, #F0FDF4, #DCFCE7)",
          border: "1px solid rgba(34,197,94,0.2)",
          borderRadius: 10,
          display: "flex", alignItems: "center", gap: 10,
          boxShadow: "var(--shadow-sm)",
        }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(34,197,94,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2.5 8l3.5 3.5 7.5-7" stroke="#059669" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#15803D", letterSpacing: "-0.03em", lineHeight: 1 }}>{completedToday}</div>
            <div style={{ fontSize: 11, color: "#059669", marginTop: 2 }}>오늘 완료</div>
          </div>
        </div>
      </div>

      <TodayTaskList tasks={tasks} stage={stage} />
    </div>
  )
}
