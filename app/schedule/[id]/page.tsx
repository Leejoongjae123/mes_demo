"use client"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { StatusBadge } from "@/components/schedule/StatusBadge"
import { ConflictAlert } from "@/components/schedule/ConflictAlert"

interface Schedule {
  id: string
  stage: string
  plannedStart: string
  plannedEnd: string
  actualStart: string | null
  actualEnd: string | null
  status: string
}

interface Order {
  id: string
  orderNo: string
  status: string
  isUrgent: boolean
  quantity: number
  dueDate: string
  model: { code: string; name: string; assemblyHours: number }
  schedules: Schedule[]
}

const STAGE_LABELS: Record<string, string> = { CORE: "코어", TANK: "탱크", ASSEMBLY: "조립" }

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [order, setOrder] = useState<Order | null>(null)
  const [editStartDates, setEditStartDates] = useState<Record<string, string>>({})
  const [conflicts, setConflicts] = useState<{ stage: string; conflictingOrderId: string }[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => r.json())
      .then((data: Order) => {
        setOrder(data)
        const dates: Record<string, string> = {}
        for (const s of data.schedules) {
          dates[s.id] = s.plannedStart.slice(0, 10)
        }
        setEditStartDates(dates)
      })
  }, [id])

  async function handleSaveSchedule(scheduleId: string) {
    setSaving(true)
    setConflicts([])
    const res = await fetch(`/api/schedules/${scheduleId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plannedStart: editStartDates[scheduleId] }),
    })
    const data = await res.json()
    setSaving(false)
    if (data.warning) {
      setConflicts(data.conflicts ?? [])
    } else {
      fetch(`/api/orders/${id}`)
        .then((r) => r.json())
        .then(setOrder)
    }
  }

  async function handleDelete() {
    if (!confirm("주문을 삭제하시겠습니까?")) return
    await fetch(`/api/orders/${id}`, { method: "DELETE" })
    router.push("/schedule")
  }

  if (!order) return <div className="p-6 text-gray-400">로딩 중...</div>

  return (
    <div className="p-6 max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">
          {order.isUrgent && <span className="text-orange-500 mr-1">⚡</span>}
          {order.orderNo}
        </h1>
        <StatusBadge status={order.status} />
      </div>

      <div className="bg-white rounded-lg border p-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-gray-500">모델:</span> {order.model.code} — {order.model.name}
        </div>
        <div>
          <span className="text-gray-500">수량:</span> {order.quantity}대
        </div>
        <div>
          <span className="text-gray-500">조립공수:</span> {order.model.assemblyHours}h
        </div>
        <div>
          <span className="text-gray-500">납기일:</span>{" "}
          {new Date(order.dueDate).toLocaleDateString("ko-KR")}
        </div>
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b font-semibold text-sm">
          공정 일정 수동 조정
        </div>
        <div className="divide-y">
          {order.schedules.map((s) => (
            <div key={s.id} className="px-4 py-3 flex items-center gap-4">
              <div className="w-16 text-sm font-medium">{STAGE_LABELS[s.stage]}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-500">시작일</label>
                  <input
                    type="date"
                    value={editStartDates[s.id] ?? ""}
                    onChange={(e) =>
                      setEditStartDates((prev) => ({ ...prev, [s.id]: e.target.value }))
                    }
                    className="border rounded px-2 py-1 text-sm"
                  />
                  <span className="text-xs text-gray-400">
                    → 종료: {s.plannedEnd.slice(0, 10)}
                  </span>
                </div>
              </div>
              <StatusBadge status={s.status} />
              <button
                onClick={() => handleSaveSchedule(s.id)}
                disabled={saving}
                className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 disabled:opacity-50"
              >
                저장
              </button>
            </div>
          ))}
        </div>
      </div>

      <ConflictAlert conflicts={conflicts} />

      <button onClick={handleDelete} className="text-sm text-red-500 hover:underline">
        주문 삭제
      </button>
    </div>
  )
}
