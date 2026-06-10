"use client"
import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

// ── Types ─────────────────────────────────────────────────────────────────────
interface ProductModel {
  id: string
  code: string
  name: string
  assemblyHours: number
  category: string
}

interface PreviewSlot {
  stage: string
  label: string
  start: Date
  end: Date
  color: string
  bg: string
  borderColor: string
}

// ── Client-side scheduler ─────────────────────────────────────────────────────
function addBizDays(date: Date, days: number): Date {
  if (days === 0) return new Date(date)
  const result = new Date(date)
  const step = days > 0 ? 1 : -1
  let remaining = Math.abs(days)
  while (remaining > 0) {
    result.setDate(result.getDate() + step)
    if (result.getDay() !== 0 && result.getDay() !== 6) remaining--
  }
  return result
}

function calcSchedule(params: {
  assemblyHours: number
  dueDate: Date
  forward: boolean
  bufferDays: number
  shiftHoursPerDay: number
  earliestStart?: Date
}): PreviewSlot[] {
  const { assemblyHours, dueDate, forward, bufferDays, shiftHoursPerDay, earliestStart } = params
  const asmDays = Math.max(1, Math.ceil(assemblyHours / shiftHoursPerDay))
  const stageDays = Math.max(1, Math.ceil(16 / shiftHoursPerDay))
  const buf = bufferDays

  const STAGE_META = [
    { stage: "CORE", label: "코어 공정", color: "#818CF8", bg: "rgba(129,140,248,0.12)", borderColor: "rgba(129,140,248,0.5)" },
    { stage: "TANK", label: "탱크 공정", color: "#38BDF8", bg: "rgba(56,189,248,0.12)", borderColor: "rgba(56,189,248,0.5)" },
    { stage: "ASSEMBLY", label: "조립 공정", color: "#FBBF24", bg: "rgba(251,191,36,0.12)", borderColor: "rgba(251,191,36,0.5)" },
  ]

  let slots: { start: Date; end: Date }[]

  if (forward) {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const coreStart = earliestStart ? new Date(earliestStart) : today
    const coreEnd = addBizDays(coreStart, stageDays - 1)
    const tankStart = addBizDays(coreEnd, 1 + buf)
    const tankEnd = addBizDays(tankStart, stageDays - 1)
    const asmStart = addBizDays(tankEnd, 1 + buf)
    const asmEnd = addBizDays(asmStart, asmDays - 1)
    slots = [
      { start: coreStart, end: coreEnd },
      { start: tankStart, end: tankEnd },
      { start: asmStart, end: asmEnd },
    ]
  } else {
    const asmEnd = new Date(dueDate)
    const asmStart = addBizDays(asmEnd, -(asmDays - 1))
    const tankEnd = addBizDays(asmStart, -(1 + buf))
    const tankStart = addBizDays(tankEnd, -(stageDays - 1))
    const coreEnd = addBizDays(tankStart, -(1 + buf))
    const coreStart = addBizDays(coreEnd, -(stageDays - 1))
    slots = [
      { start: coreStart, end: coreEnd },
      { start: tankStart, end: tankEnd },
      { start: asmStart, end: asmEnd },
    ]
  }

  return slots.map((s, i) => ({ ...s, ...STAGE_META[i] }))
}

function countCalDays(a: Date, b: Date) {
  return Math.round(Math.abs(b.getTime() - a.getTime()) / 86400000) + 1
}

function fmtDate(d: Date) {
  return d.toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" })
}
function fmtFull(d: Date) {
  return d.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })
}

// ── Sub-components ────────────────────────────────────────────────────────────
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 700, letterSpacing: "0.1em",
      color: "var(--text-4)", textTransform: "uppercase", marginBottom: 12,
      display: "flex", alignItems: "center", gap: 8,
    }}>
      <span style={{
        width: 18, height: 1.5, background: "var(--border)", display: "inline-block", borderRadius: 2,
      }} />
      {children}
    </div>
  )
}

function PillGroup<T extends string>({
  options, value, onChange,
}: {
  options: { value: T; label: string; sub?: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {options.map((opt) => {
        const active = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            style={{
              flex: 1, padding: opt.sub ? "8px 10px" : "8px 12px",
              background: active ? "#1E293B" : "var(--border-subtle)",
              border: `1.5px solid ${active ? "#3B82F6" : "var(--border)"}`,
              borderRadius: 8, cursor: "pointer",
              color: active ? "#F1F5F9" : "var(--text-3)",
              fontSize: 12, fontWeight: 600,
              textAlign: "center" as const,
              transition: "all 0.15s",
              boxShadow: active ? "0 0 0 3px rgba(59,130,246,0.12)" : "none",
              lineHeight: 1.3,
            }}
          >
            <div>{opt.label}</div>
            {opt.sub && <div style={{ fontSize: 10, opacity: 0.65, marginTop: 1 }}>{opt.sub}</div>}
          </button>
        )
      })}
    </div>
  )
}

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", marginBottom: 6, display: "block" }}>
      {children}
      {required && <span style={{ color: "var(--red)", marginLeft: 3 }}>*</span>}
    </label>
  )
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "10px 14px",
  border: "1.5px solid var(--border)", borderRadius: 8,
  fontSize: 13, color: "var(--text-1)", background: "white",
  outline: "none", transition: "border-color 0.15s, box-shadow 0.15s",
}

function focusIn(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) {
  e.currentTarget.style.borderColor = "var(--primary)"
  e.currentTarget.style.boxShadow = "0 0 0 3px rgba(37,99,235,0.1)"
}
function focusOut(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) {
  e.currentTarget.style.borderColor = "var(--border)"
  e.currentTarget.style.boxShadow = "none"
}

// ── Timeline Preview ──────────────────────────────────────────────────────────
function TimelinePreview({ slots, dueDate }: { slots: PreviewSlot[]; dueDate: string }) {
  if (!slots.length) return null

  const first = slots[0].start
  const last = slots[slots.length - 1].end
  const totalMs = last.getTime() - first.getTime() + 86400000
  const today = new Date(); today.setHours(0, 0, 0, 0)

  const toLeft = (d: Date) => Math.max(0, (d.getTime() - first.getTime()) / totalMs * 100)
  const toWidth = (s: Date, e: Date) => Math.max(2, (e.getTime() - s.getTime() + 86400000) / totalMs * 100)

  const totalDays = countCalDays(first, last)
  const leadDays = Math.round((last.getTime() - first.getTime()) / 86400000) + 1

  const todayLeft = today >= first && today <= last
    ? (today.getTime() - first.getTime()) / totalMs * 100
    : null

  const dueDateObj = dueDate ? new Date(dueDate) : null
  const dueDateLeft = dueDateObj && dueDateObj >= first && dueDateObj <= last
    ? (dueDateObj.getTime() - first.getTime()) / totalMs * 100
    : null

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        {[
          { label: "시작 예정일", value: fmtFull(first) },
          { label: "완료 예정일", value: fmtFull(last) },
          { label: "총 리드타임", value: `${leadDays}일` },
        ].map((s) => (
          <div key={s.label} style={{
            background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 8, padding: "10px 12px",
          }}>
            <div style={{ fontSize: 10, color: "#475569", marginBottom: 4, letterSpacing: "0.04em" }}>{s.label}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#E2E8F0", lineHeight: 1.2 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Gantt bars */}
      <div style={{ position: "relative", paddingBottom: 20 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {slots.map((slot) => {
            const left = toLeft(slot.start)
            const width = toWidth(slot.start, slot.end)
            const days = countCalDays(slot.start, slot.end)
            return (
              <div key={slot.stage} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{
                  width: 60, fontSize: 10, fontWeight: 600, color: slot.color,
                  flexShrink: 0, textAlign: "right" as const,
                  letterSpacing: "0.02em",
                }}>
                  {slot.label.replace(" 공정", "")}
                </div>
                <div style={{ flex: 1, position: "relative", height: 28 }}>
                  {/* Track */}
                  <div style={{
                    position: "absolute", inset: "50% 0", height: 1,
                    background: "rgba(255,255,255,0.06)", transform: "translateY(-50%)",
                  }} />
                  {/* Bar */}
                  <div
                    style={{
                      position: "absolute",
                      left: `${left}%`, width: `${width}%`,
                      top: 0, bottom: 0,
                      background: slot.bg,
                      border: `1px solid ${slot.borderColor}`,
                      borderRadius: 5,
                      display: "flex", alignItems: "center",
                      padding: "0 7px",
                      overflow: "hidden",
                    }}
                  >
                    <span style={{ fontSize: 10, fontWeight: 700, color: slot.color, whiteSpace: "nowrap" }}>
                      {fmtDate(slot.start)} – {fmtDate(slot.end)}
                    </span>
                    <span style={{ marginLeft: "auto", fontSize: 10, color: slot.color, opacity: 0.7, flexShrink: 0 }}>
                      {days}일
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Today marker */}
        {todayLeft !== null && (
          <div style={{
            position: "absolute",
            left: `calc(60px + 8px + ${todayLeft}% * (100% - 68px) / 100)`,
            top: 0, bottom: 20,
            width: 1.5, background: "#EF4444",
            zIndex: 2,
          }}>
            <div style={{
              position: "absolute", bottom: -18, transform: "translateX(-50%)",
              fontSize: 9, fontWeight: 700, color: "#EF4444", whiteSpace: "nowrap",
            }}>TODAY</div>
          </div>
        )}

        {/* Due date marker */}
        {dueDateLeft !== null && (
          <div style={{
            position: "absolute",
            left: `calc(60px + 8px + ${dueDateLeft}% * (100% - 68px) / 100)`,
            top: 0, bottom: 20,
            width: 1.5, background: "#F59E0B",
            borderStyle: "dashed",
            zIndex: 2,
          }}>
            <div style={{
              position: "absolute", bottom: -18, transform: "translateX(-50%)",
              fontSize: 9, fontWeight: 700, color: "#F59E0B", whiteSpace: "nowrap",
            }}>납기</div>
          </div>
        )}
      </div>

      {/* Stage breakdown */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 4, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        {slots.map((slot) => (
          <div key={slot.stage} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <div style={{ width: 8, height: 8, borderRadius: 2, background: slot.color, flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: "#64748B" }}>{slot.label}</span>
            </div>
            <span style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", fontVariantNumeric: "tabular-nums" }}>
              {fmtDate(slot.start)} — {fmtDate(slot.end)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
type ShiftType = "1" | "2" | "3"
type ScheduleMode = "backward" | "forward"

export default function NewOrderPage() {
  const router = useRouter()
  const [models, setModels] = useState<ProductModel[]>([])

  // Basic fields
  const [modelId, setModelId] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [dueDate, setDueDate] = useState("")
  const [isUrgent, setIsUrgent] = useState(false)

  // Scheduling options
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("backward")
  const [bufferDays, setBufferDays] = useState(0)
  const [shiftType, setShiftType] = useState<ShiftType>("1")
  const [earliestStart, setEarliestStart] = useState("")
  const [showOptions, setShowOptions] = useState(false)

  // Submit state
  const [loading, setLoading] = useState(false)
  const [conflicts, setConflicts] = useState<{ stage: string; conflictingOrderId: string }[]>([])

  const shiftHoursPerDay = shiftType === "1" ? 8 : shiftType === "2" ? 16 : 24
  const selectedModel = models.find((m) => m.id === modelId)

  useEffect(() => {
    fetch("/api/models").then((r) => r.json()).then(setModels)
  }, [])

  // Live preview (client-side)
  const preview = useMemo<PreviewSlot[]>(() => {
    if (!selectedModel) return []
    const dueDateObj = dueDate ? new Date(dueDate) : (() => { const d = new Date(); d.setDate(d.getDate() + 30); return d })()
    return calcSchedule({
      assemblyHours: selectedModel.assemblyHours,
      dueDate: dueDateObj,
      forward: scheduleMode === "forward",
      bufferDays,
      shiftHoursPerDay,
      earliestStart: earliestStart ? new Date(earliestStart) : undefined,
    })
  }, [selectedModel, dueDate, scheduleMode, bufferDays, shiftHoursPerDay, earliestStart])

  async function handleSubmit(e: React.FormEvent, force = false) {
    e.preventDefault()
    if (!dueDate) return
    setLoading(true)
    setConflicts([])
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modelId, quantity, dueDate,
        isUrgent: scheduleMode === "forward",
        bufferDays,
        shiftHoursPerDay,
        earliestStart: earliestStart || undefined,
        force,
      }),
    })
    const data = await res.json()
    setLoading(false)
    if (data.preview) {
      setConflicts(data.conflicts ?? [])
    } else if (data.id) {
      router.push("/schedule")
    }
  }

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1100 }}>
      {/* Page header */}
      <div style={{ marginBottom: 24 }}>
        <Link
          href="/schedule"
          style={{
            fontSize: 12, color: "var(--text-4)", textDecoration: "none",
            display: "inline-flex", alignItems: "center", gap: 4, marginBottom: 10,
          }}
        >
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          생산계획으로 돌아가기
        </Link>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em", marginBottom: 4 }}>
          신규 주문 등록
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-4)" }}>
          모델과 납기일을 선택하면 스케줄링 옵션에 따라 공정 일정이 실시간으로 미리 계산됩니다.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20, alignItems: "start" }}>

          {/* ── Left: Form ── */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* 기본 정보 */}
            <div style={{
              background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)", padding: "22px 22px 20px",
              boxShadow: "var(--shadow-sm)",
            }}>
              <SectionLabel>기본 주문 정보</SectionLabel>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {/* Model */}
                <div>
                  <FieldLabel required>모델 선택</FieldLabel>
                  <select
                    value={modelId} onChange={(e) => setModelId(e.target.value)}
                    required style={inputStyle} onFocus={focusIn} onBlur={focusOut}
                  >
                    <option value="">모델을 선택하세요</option>
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.category}] {m.code} — {m.name} (조립 {m.assemblyHours}h)
                      </option>
                    ))}
                  </select>
                  {selectedModel && (
                    <div style={{
                      marginTop: 6, padding: "7px 12px",
                      background: "var(--primary-light)", borderRadius: 6,
                      display: "flex", gap: 16,
                    }}>
                      <span style={{ fontSize: 11, color: "var(--primary)" }}>
                        카테고리 <strong>{selectedModel.category}</strong>
                      </span>
                      <span style={{ fontSize: 11, color: "var(--primary)" }}>
                        조립시간 <strong>{selectedModel.assemblyHours}h</strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Qty + DueDate side by side */}
                <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: 12 }}>
                  <div>
                    <FieldLabel required>수량</FieldLabel>
                    <input
                      type="number" min={1} value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      required style={inputStyle} onFocus={focusIn} onBlur={focusOut}
                    />
                  </div>
                  <div>
                    <FieldLabel required>납기일</FieldLabel>
                    <input
                      type="date" value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required style={inputStyle} onFocus={focusIn} onBlur={focusOut}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 스케줄링 옵션 */}
            <div style={{
              background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)",
              overflow: "hidden",
            }}>
              {/* Accordion header */}
              <button
                type="button"
                onClick={() => setShowOptions(!showOptions)}
                style={{
                  width: "100%", padding: "16px 22px",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  background: "none", border: "none", cursor: "pointer",
                  borderBottom: showOptions ? "1px solid var(--border)" : "none",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--border-subtle)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 7,
                    background: showOptions ? "var(--primary)" : "var(--border-subtle)",
                    border: `1.5px solid ${showOptions ? "var(--primary)" : "var(--border)"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.15s", flexShrink: 0,
                  }}>
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="2.5" stroke={showOptions ? "white" : "var(--text-3)"} strokeWidth="1.4"/>
                      <path d="M8 1.5V3M8 13V14.5M14.5 8H13M3 8H1.5M12.36 3.64l-1.06 1.06M4.7 11.3l-1.06 1.06M12.36 12.36l-1.06-1.06M4.7 4.7L3.64 3.64"
                        stroke={showOptions ? "white" : "var(--text-3)"} strokeWidth="1.4" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <div style={{ textAlign: "left" as const }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-1)" }}>스케줄링 옵션</div>
                    {!showOptions && (
                      <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 1 }}>
                        {scheduleMode === "backward" ? "납기 역산" : "즉시 배정"} ·{" "}
                        {shiftType}교대({shiftHoursPerDay}h/일) · 여유 {bufferDays}일
                      </div>
                    )}
                  </div>
                </div>
                <svg
                  width="14" height="14" viewBox="0 0 16 16" fill="none"
                  style={{ transition: "transform 0.2s", transform: showOptions ? "rotate(180deg)" : "none" }}
                >
                  <path d="M4 6l4 4 4-4" stroke="var(--text-4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>

              {showOptions && (
                <div style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 18 }}>

                  {/* 배정 방식 */}
                  <div>
                    <FieldLabel>배정 방식</FieldLabel>
                    <PillGroup<ScheduleMode>
                      value={scheduleMode}
                      onChange={setScheduleMode}
                      options={[
                        { value: "backward", label: "납기 역산", sub: "납기일 기준 후방 배정" },
                        { value: "forward", label: "즉시 배정", sub: "오늘부터 순방향 배정" },
                      ]}
                    />
                  </div>

                  {/* 교대 근무 */}
                  <div>
                    <FieldLabel>교대 근무</FieldLabel>
                    <PillGroup<ShiftType>
                      value={shiftType}
                      onChange={setShiftType}
                      options={[
                        { value: "1", label: "1교대", sub: "8h / 일" },
                        { value: "2", label: "2교대", sub: "16h / 일" },
                        { value: "3", label: "3교대", sub: "24h / 일" },
                      ]}
                    />
                    <div style={{ marginTop: 7, fontSize: 11, color: "var(--text-4)" }}>
                      교대 수가 많을수록 조립 공정 기간이 단축됩니다
                    </div>
                  </div>

                  {/* 공정 간 여유일 */}
                  <div>
                    <FieldLabel>공정 간 여유일</FieldLabel>
                    <div style={{ display: "flex", gap: 6 }}>
                      {[0, 1, 2, 3].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setBufferDays(d)}
                          style={{
                            flex: 1, padding: "9px 8px",
                            background: bufferDays === d ? "#1E293B" : "var(--border-subtle)",
                            border: `1.5px solid ${bufferDays === d ? "#3B82F6" : "var(--border)"}`,
                            borderRadius: 8, cursor: "pointer",
                            color: bufferDays === d ? "#F1F5F9" : "var(--text-3)",
                            fontSize: 13, fontWeight: 700,
                            boxShadow: bufferDays === d ? "0 0 0 3px rgba(59,130,246,0.12)" : "none",
                            transition: "all 0.15s",
                          }}
                        >
                          {d}일
                        </button>
                      ))}
                    </div>
                    <div style={{ marginTop: 7, fontSize: 11, color: "var(--text-4)" }}>
                      각 공정 사이의 여유 완충 기간 (품질 검사, 이동 등)
                    </div>
                  </div>

                  {/* 최소 시작일 (forward 전용) */}
                  {scheduleMode === "forward" && (
                    <div>
                      <FieldLabel>최소 시작일</FieldLabel>
                      <input
                        type="date" value={earliestStart}
                        onChange={(e) => setEarliestStart(e.target.value)}
                        style={inputStyle} onFocus={focusIn} onBlur={focusOut}
                        placeholder="비워두면 오늘부터 시작"
                      />
                      <div style={{ marginTop: 6, fontSize: 11, color: "var(--text-4)" }}>
                        비워두면 오늘부터 즉시 배정됩니다
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 긴급 처리 */}
            <label style={{
              display: "flex", alignItems: "center", gap: 12,
              padding: "14px 18px",
              background: isUrgent ? "rgba(245,158,11,0.06)" : "var(--surface)",
              border: `1.5px solid ${isUrgent ? "rgba(217,119,6,0.4)" : "var(--border)"}`,
              borderRadius: "var(--radius-lg)", cursor: "pointer",
              transition: "all 0.15s", boxShadow: "var(--shadow-sm)",
            }}>
              <div style={{
                width: 40, height: 22, borderRadius: 11,
                background: isUrgent ? "#F59E0B" : "var(--border)",
                position: "relative", transition: "background 0.2s", flexShrink: 0,
              }}
                onClick={() => setIsUrgent(!isUrgent)}
              >
                <div style={{
                  position: "absolute", top: 3, left: isUrgent ? 21 : 3,
                  width: 16, height: 16, borderRadius: "50%",
                  background: "white", boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                  transition: "left 0.2s",
                }} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: isUrgent ? "#B45309" : "var(--text-2)" }}>
                  긴급 주문 마킹
                </div>
                <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 2 }}>
                  주문 목록에 긴급 배지를 표시합니다 (배정 방식과 별개)
                </div>
              </div>
            </label>

            {/* Conflict warning */}
            {conflicts.length > 0 && (
              <div style={{
                padding: "14px 16px",
                background: "rgba(239,68,68,0.06)", border: "1.5px solid rgba(239,68,68,0.25)",
                borderRadius: "var(--radius-lg)",
              }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#DC2626", marginBottom: 8 }}>
                  ⚠ 일정 충돌이 감지되었습니다
                </div>
                {conflicts.map((c, i) => (
                  <div key={i} style={{ fontSize: 12, color: "#7F1D1D", marginBottom: 4 }}>
                    {c.stage} 공정 — 주문 {c.conflictingOrderId}와 겹침
                  </div>
                ))}
                <button
                  type="button"
                  onClick={(e) => handleSubmit(e as unknown as React.FormEvent, true)}
                  style={{
                    marginTop: 10, padding: "8px 16px",
                    background: "#DC2626", color: "white",
                    border: "none", borderRadius: 7,
                    fontSize: 12, fontWeight: 600, cursor: "pointer",
                  }}
                >
                  충돌 무시하고 강제 등록
                </button>
              </div>
            )}

            {/* Submit */}
            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="submit"
                disabled={loading}
                style={{
                  flex: 1, padding: "12px",
                  background: loading ? "var(--primary-muted)" : "linear-gradient(135deg, #2563EB, #1D4ED8)",
                  color: loading ? "var(--primary)" : "white",
                  border: "none", borderRadius: 9,
                  fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
                  boxShadow: loading ? "none" : "0 4px 14px rgba(37,99,235,0.35)",
                  transition: "all 0.15s", letterSpacing: "-0.01em",
                }}
              >
                {loading ? "처리 중..." : "주문 등록"}
              </button>
              <Link href="/schedule" style={{ textDecoration: "none" }}>
                <button
                  type="button"
                  style={{
                    padding: "12px 20px",
                    background: "var(--surface)", color: "var(--text-3)",
                    border: "1.5px solid var(--border)", borderRadius: 9,
                    fontSize: 14, fontWeight: 600, cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                >
                  취소
                </button>
              </Link>
            </div>
          </div>

          {/* ── Right: Live Preview ── */}
          <div style={{ position: "sticky", top: 20 }}>
            <div style={{
              background: "#0F172A",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: "var(--radius-lg)",
              padding: "22px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
            }}>
              {/* Panel header */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <div style={{
                    width: 6, height: 6, borderRadius: "50%",
                    background: preview.length > 0 ? "#22C55E" : "#475569",
                    boxShadow: preview.length > 0 ? "0 0 6px #22C55E" : "none",
                    transition: "all 0.3s",
                  }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#475569", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                    일정 미리보기
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#334155" }}>
                  {preview.length > 0
                    ? "옵션 변경 시 실시간으로 업데이트됩니다"
                    : "모델을 선택하면 예상 일정이 표시됩니다"}
                </div>
              </div>

              {preview.length > 0 ? (
                <TimelinePreview slots={preview} dueDate={dueDate} />
              ) : (
                <div style={{
                  height: 220, display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center", gap: 10,
                  border: "1px dashed rgba(255,255,255,0.06)", borderRadius: 10,
                }}>
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" opacity={0.25}>
                    <rect x="2" y="8" width="28" height="18" rx="3" stroke="#94A3B8" strokeWidth="1.5"/>
                    <path d="M8 8V5M24 8V5" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round"/>
                    <rect x="7" y="15" width="8" height="3" rx="1" fill="#94A3B8"/>
                    <rect x="17" y="15" width="10" height="3" rx="1" fill="#94A3B8" opacity="0.5"/>
                    <rect x="12" y="20" width="13" height="3" rx="1" fill="#94A3B8" opacity="0.3"/>
                  </svg>
                  <span style={{ fontSize: 12, color: "#334155", textAlign: "center" as const }}>
                    모델 선택 후<br/>일정이 자동 계산됩니다
                  </span>
                </div>
              )}

              {/* Options summary pill */}
              {preview.length > 0 && (
                <div style={{
                  marginTop: 16, padding: "8px 12px",
                  background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 8, display: "flex", gap: 12, flexWrap: "wrap" as const,
                }}>
                  {[
                    { icon: "⟲", label: scheduleMode === "backward" ? "납기 역산" : "즉시 배정" },
                    { icon: "⏱", label: `${shiftType}교대 (${shiftHoursPerDay}h/일)` },
                    { icon: "◫", label: `여유 ${bufferDays}일` },
                  ].map((item) => (
                    <span key={item.label} style={{ fontSize: 11, color: "#475569" }}>
                      {item.icon} {item.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </form>
    </div>
  )
}
