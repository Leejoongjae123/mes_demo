"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ConflictAlert } from "@/components/schedule/ConflictAlert"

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
    <div className="p-6 max-w-lg">
      <h1 className="text-xl font-bold mb-5">신규 주문 등록</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white rounded-lg border p-5">
        <div>
          <label className="block text-sm font-medium mb-1">모델 선택</label>
          <select
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm"
            required
          >
            <option value="">모델을 선택하세요</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code} — {m.name} (조립 {m.assemblyHours}h)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">수량</label>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="w-full border rounded px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">납기일</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="urgent"
            checked={isUrgent}
            onChange={(e) => setIsUrgent(e.target.checked)}
          />
          <label htmlFor="urgent" className="text-sm font-medium text-orange-600">
            ⚡ 긴급 주문 (전방 전개)
          </label>
        </div>

        {preview.length > 0 && (
          <div className="text-sm bg-gray-50 rounded p-3 space-y-1">
            <p className="font-medium text-gray-700">예상 일정</p>
            {preview.map((s) => (
              <div key={s.stage} className="flex justify-between text-xs text-gray-600">
                <span>{s.stage}</span>
                <span>
                  {new Date(s.plannedStart).toLocaleDateString("ko-KR")} ~{" "}
                  {new Date(s.plannedEnd).toLocaleDateString("ko-KR")}
                </span>
              </div>
            ))}
          </div>
        )}

        <ConflictAlert conflicts={conflicts} />

        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-blue-600 text-white py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "처리 중..." : "등록"}
          </button>
          {conflicts.length > 0 && (
            <button
              type="button"
              onClick={(e) => handleSubmit(e as unknown as React.FormEvent, true)}
              className="flex-1 bg-orange-500 text-white py-2 rounded text-sm hover:bg-orange-600"
            >
              충돌 무시하고 강제 등록
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
