"use client"
import { useMemo, useState } from "react"
import { GanttHeader, getBusinessDayDates } from "./GanttHeader"
import { GanttBar } from "./GanttBar"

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
  status: string
  isUrgent: boolean
  model: { code: string; name: string }
  schedules: Schedule[]
}

interface Props {
  orders: Order[]
  conflicts?: Set<string>
}

const TOTAL_DAYS = 14

const STAGES: { stage: string; label: string }[] = [
  { stage: "CORE", label: "코어" },
  { stage: "TANK", label: "탱크" },
  { stage: "ASSEMBLY", label: "조립" },
]

export function GanttChart({ orders, conflicts = new Set() }: Props) {
  const [offset, setOffset] = useState(0)

  const startDate = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (offset === 0) return today
    const result = new Date(today)
    const direction = offset > 0 ? 1 : -1
    let remaining = Math.abs(offset)
    while (remaining > 0) {
      result.setDate(result.getDate() + direction)
      const dow = result.getDay()
      if (dow !== 0 && dow !== 6) remaining--
    }
    return result
  }, [offset])

  const businessDays = useMemo(() => getBusinessDayDates(startDate, TOTAL_DAYS), [startDate])

  function dateToCol(dateStr: string): number {
    const d = new Date(dateStr)
    d.setHours(0, 0, 0, 0)
    for (let i = 0; i < businessDays.length; i++) {
      if (businessDays[i].getTime() === d.getTime()) return i + 2
    }
    if (d < businessDays[0]) return 2
    return TOTAL_DAYS + 2
  }

  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      {/* 툴바 */}
      <div className="flex items-center justify-between px-4 py-2 border-b bg-gray-50">
        <h2 className="font-semibold text-sm text-gray-700">간트차트</h2>
        <div className="flex gap-2 text-sm">
          <button onClick={() => setOffset((o) => o - 5)} className="px-2 py-1 border rounded hover:bg-gray-100 text-xs">◀ 5일</button>
          <button onClick={() => setOffset(0)} className="px-2 py-1 border rounded hover:bg-gray-100 text-xs">오늘</button>
          <button onClick={() => setOffset((o) => o + 5)} className="px-2 py-1 border rounded hover:bg-gray-100 text-xs">5일 ▶</button>
        </div>
        <div className="flex gap-3 text-xs text-gray-500">
          {[["bg-blue-500","코어"],["bg-emerald-500","탱크"],["bg-amber-500","조립"]].map(([c,l]) => (
            <span key={l} className="flex items-center gap-1">
              <span className={`inline-block w-3 h-3 rounded ${c}`} />{l}
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        {/* 날짜 헤더 */}
        <div
          className="grid border-b"
          style={{ gridTemplateColumns: `200px repeat(${TOTAL_DAYS}, minmax(40px,1fr))` }}
        >
          <div className="text-xs text-gray-500 px-3 py-1 font-medium border-r">주문 / 공정</div>
          <GanttHeader startDate={startDate} totalDays={TOTAL_DAYS} />
        </div>

        {/* 공정별 행 */}
        {STAGES.map(({ stage, label }) => (
          <div key={stage}>
            <div className="bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 border-b">
              {label} 공정
            </div>
            {orders.map((order) => {
              const sched = order.schedules.find((s) => s.stage === stage)
              if (!sched) return null
              const colStart = dateToCol(sched.plannedStart)
              const colEnd = dateToCol(sched.plannedEnd) + 1
              const isConflict = conflicts.has(sched.id)

              return (
                <div
                  key={order.id}
                  className="grid border-b hover:bg-gray-50"
                  style={{ gridTemplateColumns: `200px repeat(${TOTAL_DAYS}, minmax(40px,1fr))` }}
                >
                  <div className="px-3 py-1 text-xs text-gray-700 truncate border-r flex items-center gap-1">
                    {order.isUrgent && <span className="text-orange-500">⚡</span>}
                    <span className="font-mono">{order.orderNo}</span>
                    <span className="text-gray-400 truncate">{order.model.code}</span>
                  </div>
                  <GanttBar
                    colStart={colStart}
                    colEnd={colEnd}
                    stage={stage}
                    label={`${order.orderNo} · ${order.model.code}`}
                    isConflict={isConflict}
                    isUrgent={order.isUrgent}
                  />
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
