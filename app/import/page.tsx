"use client"
import { useState } from "react"
import { Button } from "@heroui/react"

type ImportType = "orders" | "models" | "bom"

const TYPE_CONFIG: Record<ImportType, { label: string; columns: string; color: string; bg: string }> = {
  orders: { label: "생산 주문", columns: "주문번호, 모델코드, 수량, 납기일, 긴급(TRUE/FALSE)", color: "#2563EB", bg: "#EFF6FF" },
  models: { label: "모델/표준공수", columns: "코드, 모델명, 카테고리, 조립공수", color: "#059669", bg: "#F0FDF4" },
  bom:    { label: "BOM 부품목록", columns: "모델코드, 부품코드, 부품명, 수량", color: "#D97706", bg: "#FFFBEB" },
}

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

export default function ImportPage() {
  const [type, setType] = useState<ImportType>("orders")
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<{ ok: boolean; created: number } | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return
    setLoading(true)
    setResult(null)
    const formData = new FormData()
    formData.append("type", type)
    formData.append("file", file)
    const res = await fetch("/api/import", { method: "POST", body: formData })
    const data = await res.json()
    setResult(data)
    setLoading(false)
  }

  const cfg = TYPE_CONFIG[type]

  return (
    <div style={{ padding: "28px 32px", maxWidth: 600 }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em" }}>
          엑셀 연동
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-4)", marginTop: 4 }}>
          엑셀 파일로 데이터를 일괄 업로드하거나 스케줄을 내보냅니다.
        </p>
      </div>

      {/* Upload card */}
      <div style={{
        background: "white", border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)", padding: 24, marginBottom: 16,
        boxShadow: "var(--shadow-sm)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg, #EFF6FF, #DBEAFE)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
              <path d="M8 1.5v9M5 4.5L8 1.5l3 3" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2.5 10.5v3h11v-3" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-1)" }}>데이터 업로드</span>
        </div>

        <form onSubmit={handleUpload} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Type selector */}
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.02em" }}>
              업로드 유형
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ImportType)}
              style={fieldStyle}
              onFocus={(e) => { e.currentTarget.style.borderColor = "var(--primary)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--primary-light)" }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.boxShadow = "none" }}
            >
              {(Object.keys(TYPE_CONFIG) as ImportType[]).map((t) => (
                <option key={t} value={t}>{TYPE_CONFIG[t].label}</option>
              ))}
            </select>
            {/* Columns hint */}
            <div style={{
              padding: "8px 12px",
              background: cfg.bg,
              border: `1px solid ${cfg.color}22`,
              borderRadius: 6, fontSize: 11, color: cfg.color,
            }}>
              <strong>필수 컬럼:</strong> {cfg.columns}
            </div>
          </div>

          {/* File input */}
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.02em" }}>
              파일 선택 (.xlsx)
            </label>
            <div style={{
              border: `2px dashed ${file ? "var(--primary)" : "var(--border)"}`,
              borderRadius: 8, padding: "20px 16px",
              textAlign: "center", cursor: "pointer",
              background: file ? "var(--primary-light)" : "var(--bg)",
              transition: "all 0.2s",
              position: "relative",
            }}>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                required
                style={{
                  position: "absolute", inset: 0, width: "100%", height: "100%",
                  opacity: 0, cursor: "pointer",
                }}
              />
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ margin: "0 auto 8px" }}>
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke={file ? "var(--primary)" : "var(--text-4)"} strokeWidth="1.5" strokeLinejoin="round"/>
                <path d="M14 2v6h6M12 12v6M9 15l3-3 3 3" stroke={file ? "var(--primary)" : "var(--text-4)"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <p style={{ fontSize: 13, color: file ? "var(--primary)" : "var(--text-3)", fontWeight: file ? 600 : 400 }}>
                {file ? file.name : "클릭하여 파일 선택"}
              </p>
              {!file && <p style={{ fontSize: 11, color: "var(--text-4)", marginTop: 2 }}>또는 파일을 여기에 드롭</p>}
            </div>
          </div>

          <Button
            type="submit"
            isDisabled={loading || !file}
            style={{
              width: "100%", padding: "11px",
              background: (loading || !file)
                ? "var(--primary-muted)"
                : "linear-gradient(135deg, #2563EB, #1D4ED8)",
              color: (loading || !file) ? "var(--primary)" : "white",
              border: "none", borderRadius: 8,
              fontSize: 14, fontWeight: 600,
              cursor: (loading || !file) ? "not-allowed" : "pointer",
              boxShadow: (loading || !file) ? "none" : "0 4px 12px rgba(37,99,235,0.3)",
            }}
          >
            {loading ? "업로드 중..." : "업로드"}
          </Button>

          {result && (
            <div style={{
              padding: "12px 16px", borderRadius: 8, fontSize: 13,
              background: result.ok ? "var(--green-bg)" : "var(--red-bg)",
              border: `1px solid ${result.ok ? "rgba(5,150,105,0.2)" : "rgba(220,38,38,0.2)"}`,
              color: result.ok ? "var(--green)" : "var(--red)",
              fontWeight: 600,
              display: "flex", alignItems: "center", gap: 8,
            }}>
              {result.ok ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M2.5 8l3.5 3.5 7.5-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  {result.created}건 처리 완료
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M5 5l6 6M11 5l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  처리 실패
                </>
              )}
            </div>
          )}
        </form>
      </div>

      {/* Export card */}
      <div style={{
        background: "white", border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)", padding: 24,
        boxShadow: "var(--shadow-sm)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg, #F0FDF4, #DCFCE7)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
              <path d="M8 10.5v-9M5 7.5l3 3 3-3" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2.5 10.5v3h11v-3" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-1)" }}>스케줄 내보내기</span>
        </div>
        <p style={{ fontSize: 12, color: "var(--text-4)", marginBottom: 14 }}>
          전체 공정 스케줄을 엑셀 파일로 다운로드합니다.
        </p>
        <a href="/api/export" style={{ textDecoration: "none" }}>
          <Button
            style={{
              background: "linear-gradient(135deg, #059669, #047857)",
              color: "white", border: "none",
              padding: "9px 20px", borderRadius: 8,
              fontSize: 13, fontWeight: 600, cursor: "pointer",
              boxShadow: "0 4px 12px rgba(5,150,105,0.25)",
              display: "inline-flex", alignItems: "center", gap: 7,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M8 10.5v-9M5 7.5l3 3 3-3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2.5 10.5v3h11v-3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            전체 공정 스케줄 다운로드 (.xlsx)
          </Button>
        </a>
      </div>
    </div>
  )
}
