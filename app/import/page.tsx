"use client"
import { useState } from "react"

type ImportType = "orders" | "models" | "bom"

const TYPE_LABELS: Record<ImportType, string> = {
  orders: "생산 주문",
  models: "모델/표준공수",
  bom: "BOM 부품목록",
}

const TYPE_COLUMNS: Record<ImportType, string> = {
  orders: "주문번호, 모델코드, 수량, 납기일, 긴급(TRUE/FALSE)",
  models: "코드, 모델명, 카테고리, 조립공수",
  bom: "모델코드, 부품코드, 부품명, 수량",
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

  return (
    <div className="p-6 max-w-xl space-y-6">
      <h1 className="text-xl font-bold">엑셀 연동</h1>

      <div className="bg-white rounded-lg border p-5 space-y-4">
        <h2 className="font-semibold text-sm">데이터 업로드</h2>
        <form onSubmit={handleUpload} className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">업로드 유형</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ImportType)}
              className="w-full border rounded px-3 py-2 text-sm"
            >
              {(Object.keys(TYPE_LABELS) as ImportType[]).map((t) => (
                <option key={t} value={t}>{TYPE_LABELS[t]}</option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-1">필수 컬럼: {TYPE_COLUMNS[type]}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">파일 선택 (.xlsx)</label>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading || !file}
            className="w-full bg-blue-600 text-white py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "업로드 중..." : "업로드"}
          </button>
        </form>
        {result && (
          <div className={`text-sm rounded p-3 ${result.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {result.ok ? `✅ ${result.created}건 처리 완료` : "❌ 처리 실패"}
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border p-5 space-y-3">
        <h2 className="font-semibold text-sm">스케줄 내보내기</h2>
        <a
          href="/api/export"
          className="inline-block bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700"
        >
          전체 공정 스케줄 다운로드 (.xlsx)
        </a>
      </div>
    </div>
  )
}
