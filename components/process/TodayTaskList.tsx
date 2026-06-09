"use client"
import { useState } from "react"
import { StatusBadge } from "@/components/schedule/StatusBadge"

interface Task {
  id: string
  orderNo: string
  modelCode: string
  modelName: string
  quantity: number
  plannedStart: string
  plannedEnd: string
  status: string
  isUrgent: boolean
}

interface Props {
  tasks: Task[]
  stage: string
}

const STAGE_LABELS: Record<string, string> = { core: "코어", tank: "탱크", assembly: "조립" }

export function TodayTaskList({ tasks, stage }: Props) {
  const [statuses, setStatuses] = useState<Record<string, string>>(
    Object.fromEntries(tasks.map((t) => [t.id, t.status]))
  )
  const [saving, setSaving] = useState<string | null>(null)

  async function handleStart(scheduleId: string) {
    setSaving(scheduleId)
    const now = new Date().toISOString()
    const res = await fetch(`/api/schedules/${scheduleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "IN_PROGRESS", actualStart: now }),
    })
    if (res.ok) setStatuses((prev) => ({ ...prev, [scheduleId]: "IN_PROGRESS" }))
    setSaving(null)
  }

  async function handleComplete(scheduleId: string) {
    setSaving(scheduleId)
    const now = new Date().toISOString()
    const res = await fetch(`/api/schedules/${scheduleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "COMPLETED", actualEnd: now }),
    })
    if (res.ok) setStatuses((prev) => ({ ...prev, [scheduleId]: "COMPLETED" }))
    setSaving(null)
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p className="text-4xl mb-2">✅</p>
        <p>오늘 {STAGE_LABELS[stage]} 공정 작업이 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => {
        const status = statuses[task.id]
        const isCompleted = status === "COMPLETED"
        const isInProgress = status === "IN_PROGRESS"
        return (
          <div
            key={task.id}
            className={`bg-white rounded-lg border p-4 flex items-center justify-between ${
              isCompleted ? "opacity-60" : ""
            } ${task.isUrgent ? "border-orange-300 bg-orange-50" : ""}`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {task.isUrgent && <span className="text-orange-500 text-sm">⚡</span>}
                <span className="font-mono text-sm font-semibold">{task.orderNo}</span>
                <StatusBadge status={status} />
              </div>
              <p className="text-sm text-gray-700">{task.modelCode} — {task.modelName}</p>
              <p className="text-xs text-gray-400">
                수량 {task.quantity}대 · 계획 {task.plannedStart.slice(0, 10)} ~ {task.plannedEnd.slice(0, 10)}
              </p>
            </div>
            <div className="flex gap-2">
              {!isCompleted && !isInProgress && (
                <button
                  onClick={() => handleStart(task.id)}
                  disabled={saving === task.id}
                  className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  작업 시작
                </button>
              )}
              {isInProgress && (
                <button
                  onClick={() => handleComplete(task.id)}
                  disabled={saving === task.id}
                  className="text-sm bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 disabled:opacity-50"
                >
                  완료 체크
                </button>
              )}
              {isCompleted && <span className="text-green-600 text-sm font-medium">✓ 완료</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
