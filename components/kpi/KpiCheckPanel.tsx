interface Schedule {
  id: string
  stage: string
  plannedStart: string
  plannedEnd: string
  status: string
}

interface Order {
  id: string
  orderNo: string
  isUrgent: boolean
  dueDate: string
  schedules: Schedule[]
}

interface KpiCheck {
  label: string
  pass: boolean
  detail: string
  count: number
}

function runChecks(orders: Order[]): KpiCheck[] {
  const now = new Date()
  now.setHours(0, 0, 0, 0)

  const lateOrders = orders.filter((o) => {
    const asm = o.schedules.find((s) => s.stage === "ASSEMBLY")
    if (!asm) return false
    return new Date(asm.plannedEnd) > new Date(o.dueDate)
  })

  const sequenceViolations = orders.filter((o) => {
    const core = o.schedules.find((s) => s.stage === "CORE")
    const tank = o.schedules.find((s) => s.stage === "TANK")
    const asm  = o.schedules.find((s) => s.stage === "ASSEMBLY")
    if (!core || !tank || !asm) return false
    return (
      new Date(tank.plannedStart) < new Date(core.plannedEnd) ||
      new Date(asm.plannedStart)  < new Date(tank.plannedEnd)
    )
  })

  const urgentDelayed = orders.filter((o) => {
    if (!o.isUrgent) return false
    const core = o.schedules.find((s) => s.stage === "CORE")
    if (!core) return false
    return (new Date(core.plannedStart).getTime() - now.getTime()) / 86400000 > 3
  })

  const coreDateMap = new Map<string, number>()
  for (const o of orders) {
    const core = o.schedules.find((s) => s.stage === "CORE")
    if (!core) continue
    const key = core.plannedStart.slice(0, 10)
    coreDateMap.set(key, (coreDateMap.get(key) ?? 0) + 1)
  }
  const coreConflictDays = [...coreDateMap.entries()].filter(([, cnt]) => cnt > 1)

  return [
    {
      label: "납기 준수",
      pass: lateOrders.length === 0,
      count: lateOrders.length,
      detail: lateOrders.length === 0 ? "모든 주문 납기일 내 완료 예정" : `${lateOrders.length}건 납기 초과 위험`,
    },
    {
      label: "공정 선후관계",
      pass: sequenceViolations.length === 0,
      count: sequenceViolations.length,
      detail: sequenceViolations.length === 0 ? "코어→탱크→조립 순서 정상" : `${sequenceViolations.length}건 순서 위반`,
    },
    {
      label: "긴급 즉시 배정",
      pass: urgentDelayed.length === 0,
      count: urgentDelayed.length,
      detail: urgentDelayed.length === 0 ? "모든 긴급 주문 즉시 배정됨" : `${urgentDelayed.length}건 배정 지연`,
    },
    {
      label: "코어 라인 중복",
      pass: coreConflictDays.length === 0,
      count: coreConflictDays.length,
      detail: coreConflictDays.length === 0 ? "코어 라인 중복 배정 없음" : `${coreConflictDays.length}일 중복 배정`,
    },
  ]
}

function stageStats(orders: Order[], stage: string) {
  const scheds = orders.flatMap((o) => o.schedules).filter((s) => s.stage === stage)
  return {
    total:      scheds.length,
    pending:    scheds.filter((s) => s.status === "PENDING").length,
    inProgress: scheds.filter((s) => s.status === "IN_PROGRESS").length,
    completed:  scheds.filter((s) => s.status === "COMPLETED").length,
  }
}

const STAGE_CONFIG = [
  { stage: "CORE",     label: "코어" },
  { stage: "TANK",     label: "탱크" },
  { stage: "ASSEMBLY", label: "조립" },
]

export function KpiCheckPanel({ orders }: { orders: Order[] }) {
  const checks     = runChecks(orders)
  const passCount  = checks.filter((c) => c.pass).length
  const allPass    = passCount === checks.length
  const hasError   = checks.some((c) => !c.pass && c.count > 0)

  const totalOrders    = orders.length
  const urgentActive   = orders.filter((o) => o.isUrgent && o.schedules.some((s) => s.status !== "COMPLETED")).length
  const overdueOrders  = orders.filter((o) => new Date(o.dueDate) < new Date() && o.schedules.some((s) => s.status !== "COMPLETED")).length
  const completedAll   = orders.filter((o) => o.schedules.length > 0 && o.schedules.every((s) => s.status === "COMPLETED")).length

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

      {/* KPI rule checks */}
      <div style={{
        background: "white",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        boxShadow: "var(--shadow-sm)",
      }}>
        <div style={{
          padding: "11px 16px",
          borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-1)" }}>KPI 룰 체크</span>
          <span style={{
            fontSize: 12, fontWeight: 700,
            color: allPass ? "#16A34A" : hasError ? "#DC2626" : "var(--orange)",
          }}>
            {passCount}/{checks.length}
          </span>
        </div>

        {/* Score bar */}
        <div style={{ height: 3, background: "var(--border-subtle)" }}>
          <div style={{
            height: "100%",
            width: `${(passCount / checks.length) * 100}%`,
            background: allPass ? "#16A34A" : hasError ? "#DC2626" : "var(--orange)",
            transition: "width 0.4s ease",
          }} />
        </div>

        <div>
          {checks.map((c, i) => (
            <div key={i} style={{
              padding: "10px 16px",
              borderBottom: i < checks.length - 1 ? "1px solid var(--border-subtle)" : "none",
              display: "flex", alignItems: "center", gap: 10,
              background: c.pass ? "white" : "#FFFBFA",
            }}>
              {/* Status dot */}
              <div style={{
                width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: c.pass ? "#F0FDF4" : "#FEF2F2",
                fontSize: 10, fontWeight: 900,
                color: c.pass ? "#16A34A" : "#DC2626",
              }}>
                {c.pass ? "✓" : "✗"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: c.pass ? "var(--text-1)" : "#B91C1C" }}>
                  {c.label}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 1 }}>{c.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stage progress */}
      <div style={{
        background: "white",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        boxShadow: "var(--shadow-sm)",
      }}>
        <div style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-1)" }}>공정별 진행률</span>
        </div>
        <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 14 }}>
          {STAGE_CONFIG.map((sc) => {
            const st  = stageStats(orders, sc.stage)
            const pct = st.total > 0 ? Math.round((st.completed / st.total) * 100) : 0
            const ipPct = st.total > 0 ? Math.round((st.inProgress / st.total) * 100) : 0
            return (
              <div key={sc.stage}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)" }}>{sc.label}</span>
                  <div style={{ display: "flex", gap: 10, fontSize: 11, color: "var(--text-4)" }}>
                    {st.inProgress > 0 && <span style={{ color: "var(--primary)", fontWeight: 600 }}>진행 {st.inProgress}</span>}
                    {st.pending > 0    && <span>대기 {st.pending}</span>}
                    <span style={{ color: "#16A34A", fontWeight: 600 }}>완료 {st.completed}</span>
                  </div>
                </div>
                <div style={{ background: "var(--border-subtle)", borderRadius: 3, height: 5, overflow: "hidden", position: "relative" }}>
                  <div style={{
                    position: "absolute", left: 0, top: 0, height: "100%",
                    width: `${pct + ipPct}%`,
                    background: "var(--primary-muted)",
                    borderRadius: 3,
                  }} />
                  <div style={{
                    position: "absolute", left: 0, top: 0, height: "100%",
                    width: `${pct}%`,
                    background: "var(--primary)",
                    borderRadius: 3,
                    transition: "width 0.4s ease",
                  }} />
                </div>
                <div style={{ textAlign: "right", fontSize: 10, color: "var(--text-4)", marginTop: 2 }}>
                  {pct}%
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Summary stats – minimal 2×2 */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {[
          { label: "전체 주문",  value: totalOrders,   sub: "건", color: "var(--primary)" },
          { label: "완료",       value: completedAll,  sub: "건", color: "#16A34A" },
          { label: "진행 긴급",  value: urgentActive,  sub: "건", color: "var(--orange)" },
          { label: "납기 위험",  value: overdueOrders, sub: "건", color: "#DC2626" },
        ].map(({ label, value, color }) => (
          <div key={label} style={{
            padding: "10px 12px",
            background: "white",
            border: "1px solid var(--border)",
            borderRadius: 8,
            boxShadow: "var(--shadow-sm)",
          }}>
            <div style={{ fontSize: 22, fontWeight: 800, color, letterSpacing: "-0.04em", lineHeight: 1 }}>
              {value}
            </div>
            <div style={{ fontSize: 10, color: "var(--text-4)", marginTop: 3, letterSpacing: "0.03em" }}>
              {label}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
