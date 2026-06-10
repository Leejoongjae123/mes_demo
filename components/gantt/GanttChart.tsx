"use client"
import { useMemo, useState, useRef, useCallback } from "react"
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

interface DragState {
  scheduleId: string
  orderId: string
  stage: string
  colSpan: number
  grabOffset: number  // which col within bar was grabbed (0-indexed from barStart)
  originalColStart: number
}

interface GhostBar {
  orderId: string
  stage: string
  colStart: number
  colEnd: number
  label: string
  isUrgent: boolean
}

const TOTAL_DAYS = 14
const LABEL_WIDTH = 180

const STAGES: { stage: string; label: string }[] = [
  { stage: "CORE",     label: "코어" },
  { stage: "TANK",     label: "탱크" },
  { stage: "ASSEMBLY", label: "조립" },
]

export function GanttChart({ orders: initialOrders, conflicts = new Set<string>() }: {
  orders: Order[]
  conflicts?: Set<string>
}) {
  const [offset, setOffset] = useState(0)
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [dragState, setDragState] = useState<DragState | null>(null)
  const [ghostBar, setGhostBar] = useState<GhostBar | null>(null)
  const [saving, setSaving] = useState(false)
  const [savedId, setSavedId] = useState<string | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  const startDate = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (offset === 0) return today
    const result = new Date(today)
    const dir = offset > 0 ? 1 : -1
    let rem = Math.abs(offset)
    while (rem > 0) {
      result.setDate(result.getDate() + dir)
      const dow = result.getDay()
      if (dow !== 0 && dow !== 6) rem--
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
    return d < businessDays[0] ? 2 : TOTAL_DAYS + 2
  }

  function colToDate(col: number): Date | null {
    const idx = col - 2
    if (idx < 0 || idx >= businessDays.length) return null
    return businessDays[idx]
  }

  function computeColFromX(clientX: number): number {
    const rect = gridRef.current?.getBoundingClientRect()
    if (!rect) return 2
    const x = clientX - rect.left - LABEL_WIDTH
    const colWidth = (rect.width - LABEL_WIDTH) / TOTAL_DAYS
    const col = Math.floor(x / colWidth) + 2
    return Math.max(2, Math.min(TOTAL_DAYS + 1, col))
  }

  const handleDragStart = useCallback((
    e: React.DragEvent,
    scheduleId: string,
    orderId: string,
    stage: string,
    colStart: number,
    colEnd: number,
  ) => {
    const grabCol = computeColFromX(e.clientX)
    const grabOffset = grabCol - colStart
    setDragState({
      scheduleId, orderId, stage,
      colSpan: colEnd - colStart,
      grabOffset: Math.max(0, grabOffset),
      originalColStart: colStart,
    })
    e.dataTransfer.effectAllowed = "move"
    // Transparent drag image
    const img = new Image()
    img.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
    e.dataTransfer.setDragImage(img, 0, 0)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent, orderId: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    if (!dragState || dragState.orderId !== orderId) return

    const targetCol = computeColFromX(e.clientX)
    const newColStart = Math.max(2, Math.min(TOTAL_DAYS + 2 - dragState.colSpan, targetCol - dragState.grabOffset))
    const newColEnd = newColStart + dragState.colSpan

    const order = orders.find((o) => o.id === orderId)
    if (!order) return

    setGhostBar({
      orderId,
      stage: dragState.stage,
      colStart: newColStart,
      colEnd: newColEnd,
      label: `${order.orderNo} · ${order.model.code}`,
      isUrgent: order.isUrgent,
    })
  }, [dragState, orders])

  const handleDrop = useCallback(async (e: React.DragEvent, orderId: string) => {
    e.preventDefault()
    if (!dragState || dragState.orderId !== orderId || !ghostBar) {
      setDragState(null)
      setGhostBar(null)
      return
    }

    const newStartDate = colToDate(ghostBar.colStart)
    if (!newStartDate) {
      setDragState(null)
      setGhostBar(null)
      return
    }

    const dateStr = `${newStartDate.getFullYear()}-${String(newStartDate.getMonth() + 1).padStart(2, "0")}-${String(newStartDate.getDate()).padStart(2, "0")}`

    // Optimistic update
    const durationMs = (() => {
      const order = orders.find((o) => o.id === orderId)
      const sched = order?.schedules.find((s) => s.id === dragState.scheduleId)
      if (!sched) return 0
      return new Date(sched.plannedEnd).getTime() - new Date(sched.plannedStart).getTime()
    })()

    setOrders((prev) => prev.map((o) => {
      if (o.id !== orderId) return o
      return {
        ...o,
        schedules: o.schedules.map((s) => {
          if (s.id !== dragState.scheduleId) return s
          const newEnd = new Date(newStartDate.getTime() + durationMs)
          return {
            ...s,
            plannedStart: newStartDate.toISOString(),
            plannedEnd: newEnd.toISOString(),
          }
        }),
      }
    }))

    setDragState(null)
    setGhostBar(null)
    setSaving(true)

    try {
      await fetch(`/api/schedules/${dragState.scheduleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plannedStart: dateStr }),
      })
      setSavedId(dragState.scheduleId)
      setTimeout(() => setSavedId(null), 1500)
    } catch {
      // revert on error
      setOrders(initialOrders)
    } finally {
      setSaving(false)
    }
  }, [dragState, ghostBar, orders, initialOrders])

  const handleDragEnd = useCallback(() => {
    setDragState(null)
    setGhostBar(null)
  }, [])

  return (
    <div style={{
      background: "white",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      overflow: "hidden",
      boxShadow: "var(--shadow-sm)",
    }}>
      {/* Toolbar */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "10px 16px",
        borderBottom: "1px solid var(--border)",
        background: "linear-gradient(to right, #F8FAFC, white)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-1)" }}>간트차트</span>
          {saving && (
            <span style={{ fontSize: 11, color: "var(--primary)", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: "var(--primary)", animation: "pulse 1s infinite" }} />
              저장 중...
            </span>
          )}
          {savedId && !saving && (
            <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 600 }}>✓ 저장됨</span>
          )}
        </div>

        <div style={{ display: "flex", gap: 4 }}>
          {[
            { label: "◀ 5일", action: () => setOffset((o) => o - 5) },
            { label: "오늘", action: () => setOffset(0) },
            { label: "5일 ▶", action: () => setOffset((o) => o + 5) },
          ].map(({ label, action }) => (
            <button
              key={label}
              onClick={action}
              style={{
                padding: "4px 10px",
                border: "1px solid var(--border)",
                borderRadius: 6,
                background: "white",
                fontSize: 11,
                fontWeight: 600,
                color: label === "오늘" ? "var(--primary)" : "var(--text-3)",
                cursor: "pointer",
                transition: "all 0.1s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = "var(--primary-light)"
                ;(e.currentTarget as HTMLElement).style.borderColor = "var(--primary)"
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = "white"
                ;(e.currentTarget as HTMLElement).style.borderColor = "var(--border)"
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          {[
            { stage: "CORE",     label: "코어",  color: "#1E40AF" },
            { stage: "TANK",     label: "탱크",  color: "#2563EB" },
            { stage: "ASSEMBLY", label: "조립",  color: "#60A5FA" },
          ].map(({ label, color }) => (
            <span key={label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--text-3)" }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: color, flexShrink: 0 }} />
              {label}
            </span>
          ))}
          <span style={{ fontSize: 10, color: "var(--text-4)", marginLeft: 4 }}>드래그로 일정 조정</span>
        </div>
      </div>

      <div style={{ overflowX: "auto" }} ref={gridRef}>
        {/* Date header */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `${LABEL_WIDTH}px repeat(${TOTAL_DAYS}, minmax(36px,1fr))`,
            borderBottom: "1px solid var(--border)",
            background: "#F8FAFC",
          }}
        >
          <div style={{
            fontSize: 11, color: "var(--text-4)", padding: "6px 12px",
            fontWeight: 600, borderRight: "1px solid var(--border)",
            letterSpacing: "0.05em", textTransform: "uppercase",
          }}>
            주문 / 공정
          </div>
          <GanttHeader startDate={startDate} totalDays={TOTAL_DAYS} />
        </div>

        {/* Stage rows */}
        {STAGES.map(({ stage, label }) => (
          <div key={stage}>
            {/* Stage header */}
            <div style={{
              padding: "4px 12px",
              background: "#F1F5F9",
              borderBottom: "1px solid var(--border)",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <div style={{
                width: 6, height: 6, borderRadius: "50%",
                background: stage === "CORE" ? "#1E40AF" : stage === "TANK" ? "#2563EB" : "#60A5FA",
              }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                {label} 공정
              </span>
            </div>

            {/* Order rows */}
            {orders.map((order) => {
              const sched = order.schedules.find((s) => s.stage === stage)
              if (!sched) return null

              const colStart = dateToCol(sched.plannedStart)
              const colEnd   = dateToCol(sched.plannedEnd) + 1
              const isConflict  = conflicts.has(sched.id)
              const isThisDragging = dragState?.scheduleId === sched.id
              const showGhost = ghostBar?.orderId === order.id && ghostBar.stage === stage

              return (
                <div
                  key={order.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: `${LABEL_WIDTH}px repeat(${TOTAL_DAYS}, minmax(36px,1fr))`,
                    borderBottom: "1px solid var(--border-subtle)",
                    transition: "background 0.1s",
                  }}
                  onDragOver={(e) => handleDragOver(e, order.id)}
                  onDrop={(e) => handleDrop(e, order.id)}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "#F8FAFC" }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "white" }}
                >
                  {/* Label */}
                  <div style={{
                    padding: "0 10px",
                    fontSize: 11,
                    color: "var(--text-3)",
                    overflow: "hidden",
                    borderRight: "1px solid var(--border)",
                    display: "flex", alignItems: "center", gap: 5,
                    height: 28,
                  }}>
                    {order.isUrgent && (
                      <span style={{
                        width: 4, height: 4, borderRadius: "50%",
                        background: "var(--orange)", flexShrink: 0,
                      }} />
                    )}
                    <span style={{ fontFamily: "monospace", fontWeight: 600, fontSize: 11, color: "var(--text-2)" }}>
                      {order.orderNo}
                    </span>
                    <span style={{ color: "var(--text-4)", fontSize: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {order.model.code}
                    </span>
                  </div>

                  {/* Ghost bar (drop preview) */}
                  {showGhost && ghostBar && (
                    <GanttBar
                      colStart={ghostBar.colStart}
                      colEnd={ghostBar.colEnd}
                      stage={stage}
                      label={ghostBar.label}
                      isGhost
                    />
                  )}

                  {/* Actual bar */}
                  <GanttBar
                    colStart={colStart}
                    colEnd={colEnd}
                    stage={stage}
                    label={`${order.orderNo} · ${order.model.code}`}
                    isConflict={isConflict}
                    isUrgent={order.isUrgent}
                    isDragging={isThisDragging}
                    onDragStart={(e) => handleDragStart(e, sched.id, order.id, stage, colStart, colEnd)}
                    onDragEnd={handleDragEnd}
                  />
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  )
}
