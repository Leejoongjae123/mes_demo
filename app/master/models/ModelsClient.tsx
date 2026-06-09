"use client"
import { useState } from "react"
import { ModelForm } from "@/components/master/ModelForm"

interface Model {
  id: string
  code: string
  name: string
  category: string
  assemblyHours: number
  _count: { orders: number; bomItems: number }
}

export function ModelsClient({ models }: { models: Model[] }) {
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState<Model | undefined>()

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold">모델 기준정보 ({models.length}종)</h1>
        <button
          onClick={() => { setEditTarget(undefined); setShowForm(true) }}
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
        >
          + 모델 추가
        </button>
      </div>
      <div className="bg-white rounded-lg border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-gray-600">코드</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">모델명</th>
              <th className="px-3 py-2 text-center font-medium text-gray-600">카테고리</th>
              <th className="px-3 py-2 text-center font-medium text-gray-600">조립공수</th>
              <th className="px-3 py-2 text-center font-medium text-gray-600">주문수</th>
              <th className="px-3 py-2 text-center font-medium text-gray-600">BOM</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {models.map((m) => (
              <tr key={m.id} className="border-b hover:bg-gray-50">
                <td className="px-3 py-2 font-mono font-semibold text-blue-700">{m.code}</td>
                <td className="px-3 py-2">{m.name}</td>
                <td className="px-3 py-2 text-center">
                  <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs">{m.category}</span>
                </td>
                <td className="px-3 py-2 text-center">{m.assemblyHours}h</td>
                <td className="px-3 py-2 text-center">{m._count.orders}</td>
                <td className="px-3 py-2 text-center">{m._count.bomItems}</td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => { setEditTarget(m); setShowForm(true) }}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    수정
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showForm && (
        <ModelForm initial={editTarget} onClose={() => setShowForm(false)} />
      )}
    </>
  )
}
