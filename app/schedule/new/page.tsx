"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@heroui/react"
import { ConflictAlert } from "@/components/schedule/ConflictAlert"
import Link from "next/link"

interface ProductModel {
  id: string
  code: string
  name: string
  assemblyHours: number
}

interface Conflict {
  stage: string
  conflictingOrderId: string
}
interface SlotPreview {
  stage: string
  plannedStart: string
  plannedEnd: string
}

const STAGE_LABELS: Record<string, string> = { CORE: "코어 공정", TANK: "탱크 공정", ASSEMBLY: "조립 공정" }

const fieldStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 14px",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 14,
  color: "var(--text-1)",
  background: "white",
  outline: "none",
  transition: "border-color 0.15s, box-shadow 0.15s",
}

export default function NewOrderPage() {
  const router = useRouter()
  const [models, setModels] = useState<ProductModel[]>([])
  const [modelId, setModelId] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [dueDate, setDueDate] = useState("")
  const [isUrgent, setIsUrgent] = useState(false)
  const [conflicts, setConflicts] = useState<Conflict[]>([])
  const [preview, setPreview] = useState<SlotPreview[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch("/api/models")
      .then((r) => r.json())
      .then(setModels)
  }, [])

  async function handleSubmit(e: React.FormEvent, force = false) {
    e.preventDefault()
    setLoading(true)
    setConflicts([])
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modelId, quantity, dueDate, isUrgent, force }),
    })
    const data = await res.json()
    setLoading(false)
    if (data.preview) {
      setConflicts(data.conflicts ?? [])
      setPreview(data.slots ?? [])
    } else if (data.id) {
      router.push("/schedule")
    }
  }

  return (
    <div style={{ padding: "28px 32px", maxWidth: 560 }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <Link
            href="/schedule"
            style={{
              fontSize: 12, color: "var(--text-4)", textDecoration: "none",
              display: "flex", alignItems: "center", gap: 4,
            }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            생산계획으로 돌아가기
          </Link>
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em" }}>
          신규 주문 등록
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-4)", marginTop: 4 }}>
          모델과 납기일을 입력하면 자동으로 공정 일정이 배정됩니다.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{
          background: "white",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          padding: "24px",
          display: "flex", flexDirection: "column", gap: 18,
          boxShadow: "var(--shadow-sm)",
        }}>
          {/* Model select */}
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.02em" }}>
              모델 선택 <span style={{ color: "var(--red)" }}>*</span>
            </label>
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              required
              style={fieldStyle}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "var(--primary)"
                e.currentTarget.style.boxShadow = "0 0 0 3px var(--primary-light)"
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "var(--border)"
                e.currentTarget.style.boxShadow = "none"
              }}
            >
              <option value="">모델을 선택하세요</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code} — {m.name} (조립 {m.assemblyHours}h)
                </option>
              ))}
            </select>
          </div>

          {/* Quantity */}
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.02em" }}>
              수량 <span style={{ color: "var(--red)" }}>*</span>
            </label>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              required
              style={fieldStyle}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "var(--primary)"
                e.currentTarget.style.boxShadow = "0 0 0 3px var(--primary-light)"
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "var(--border)"
                e.currentTarget.style.boxShadow = "none"
              }}
            />
          </div>

          {/* Due date */}
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.02em" }}>
              납기일 <span style={{ color: "var(--red)" }}>*</span>
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
              style={fieldStyle}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "var(--primary)"
                e.currentTarget.style.boxShadow = "0 0 0 3px var(--primary-light)"
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "var(--border)"
                e.currentTarget.style.boxShadow = "none"
              }}
            />
          </div>

          {/* Urgent toggle */}
          <label style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "12px 14px",
            background: isUrgent ? "var(--orange-bg)" : "var(--border-subtle)",
            border: `1px solid ${isUrgent ? "rgba(217,119,6,0.3)" : "var(--border)"}`,
            borderRadius: 8, cursor: "pointer",
            transition: "all 0.15s",
          }}>
            <input
              type="checkbox"
              checked={isUrgent}
              onChange={(e) => setIsUrgent(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: "var(--orange)", cursor: "pointer" }}
            />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: isUrgent ? "var(--orange)" : "var(--text-2)" }}>
                긴급 주문
              </div>
              <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 1 }}>
                전방 전개 — 현재 일정 앞에 즉시 배정
              </div>
            </div>
          </label>

          {/* Schedule preview */}
          {preview.length > 0 && (
            <div style={{
              background: "var(--primary-light)",
              border: "1px solid var(--primary-muted)",
              borderRadius: 8, padding: 14,
            }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", marginBottom: 10 }}>
                예상 공정 일정
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {preview.map((s) => (
                  <div key={s.stage} style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    fontSize: 12, color: "var(--text-2)",
                  }}>
                    <span style={{ fontWeight: 600 }}>{STAGE_LABELS[s.stage] ?? s.stage}</span>
                    <span style={{ fontFamily: "monospace", color: "var(--text-3)", fontSize: 11 }}>
                      {new Date(s.plannedStart).toLocaleDateString("ko-KR")}
                      {" "}~{" "}
                      {new Date(s.plannedEnd).toLocaleDateString("ko-KR")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <ConflictAlert conflicts={conflicts} />

          {/* Actions */}
          <div style={{ display: "flex", gap: 10, paddingTop: 4 }}>
            <Button
              type="submit"
              isDisabled={loading}
              style={{
                flex: 1, padding: "10px",
                background: loading
                  ? "var(--primary-muted)"
                  : "linear-gradient(135deg, #2563EB, #1D4ED8)",
                color: loading ? "var(--primary)" : "white",
                border: "none", borderRadius: 8,
                fontSize: 14, fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
                boxShadow: loading ? "none" : "0 4px 12px rgba(37,99,235,0.3)",
              }}
            >
              {loading ? "처리 중..." : "등록"}
            </Button>
            {conflicts.length > 0 && (
              <Button
                type="button"
                onPress={(e) => handleSubmit(e as unknown as React.FormEvent, true)}
                style={{
                  flex: 1, padding: "10px",
                  background: "linear-gradient(135deg, #F59E0B, #D97706)",
                  color: "white",
                  border: "none", borderRadius: 8,
                  fontSize: 13, fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                충돌 무시하고 강제 등록
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}
