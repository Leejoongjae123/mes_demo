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
}

function runChecks(orders: Order[]): KpiCheck[] {
  const now = new Date()
  now.setHours(0, 0, 0, 0)

  // 룰 1: 납기 준수
  const lateOrders = orders.filter((o) => {
    const asm = o.schedules.find((s) => s.stage === "ASSEMBLY")
    if (!asm) return false
    return new Date(asm.plannedEnd) > new Date(o.dueDate)
  })

  // 룰 2: 공정 선후관계
  const sequenceViolations = orders.filter((o) => {
    const core = o.schedules.find((s) => s.stage === "CORE")
    const tank = o.schedules.find((s) => s.stage === "TANK")
    const asm = o.schedules.find((s) => s.stage === "ASSEMBLY")
    if (!core || !tank || !asm) return false
    return (
      new Date(tank.plannedStart) < new Date(core.plannedEnd) ||
      new Date(asm.plannedStart) < new Date(tank.plannedEnd)
    )
  })

  // 룰 3: 긴급 주문 즉시 배정
  const urgentDelayed = orders.filter((o) => {
    if (!o.isUrgent) return false
    const core = o.schedules.find((s) => s.stage === "CORE")
    if (!core) return false
    const diff = (new Date(core.plannedStart).getTime() - now.getTime()) / 86400000
    return diff > 3
  })

  // 룰 4: 코어 라인 중복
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
      detail:
        lateOrders.length === 0
          ? "모든 주문이 납기일 내 완료 예정"
          : `${lateOrders.length}건 납기 초과 위험 (${lateOrders
              .map((o) => o.orderNo)
              .slice(0, 3)
              .join(", ")}${lateOrders.length > 3 ? "..." : ""})`,
    },
    {
      label: "공정 선후관계",
      pass: sequenceViolations.length === 0,
      detail:
        sequenceViolations.length === 0
          ? "모든 주문이 코어→탱크→조립 순서 준수"
          : `${sequenceViolations.length}건 순서 위반`,
    },
    {
      label: "긴급 주문 즉시 배정",
      pass: urgentDelayed.length === 0,
      detail:
        urgentDelayed.length === 0
          ? "모든 긴급 주문 즉시 배정됨"
          : `${urgentDelayed.length}건 긴급 주문 배정 지연`,
    },
    {
      label: "코어 라인 중복 없음",
      pass: coreConflictDays.length === 0,
      detail:
        coreConflictDays.length === 0
          ? "코어 라인 중복 배정 없음"
          : `${coreConflictDays.length}일 중복 배정 (${coreConflictDays
              .map(([d]) => d)
              .slice(0, 3)
              .join(", ")})`,
    },
  ]
}

export function KpiCheckPanel({ orders }: { orders: Order[] }) {
  const checks = runChecks(orders)
  const passCount = checks.filter((c) => c.pass).length

  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
        <h3 className="font-semibold text-sm">KPI 룰 체크</h3>
        <span
          className={`text-sm font-bold ${
            passCount === checks.length ? "text-green-600" : "text-red-500"
          }`}
        >
          {passCount}/{checks.length} 통과
        </span>
      </div>
      <div className="divide-y">
        {checks.map((c, i) => (
          <div key={i} className="px-4 py-3 flex items-start gap-3">
            <span
              className={`text-lg mt-0.5 ${c.pass ? "text-green-500" : "text-red-500"}`}
            >
              {c.pass ? "✓" : "✗"}
            </span>
            <div>
              <p
                className={`text-sm font-medium ${
                  c.pass ? "text-gray-700" : "text-red-700"
                }`}
              >
                {c.label}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{c.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
