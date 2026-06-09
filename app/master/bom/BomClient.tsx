"use client"
import { useState } from "react"

interface Model { id: string; code: string }
interface BomItem {
  id: string
  modelId: string
  partCode: string
  partName: string
  quantity: number
  model: { code: string }
}

export function BomClient({ models, initialItems }: { models: Model[]; initialItems: BomItem[] }) {
  const [items, setItems] = useState(initialItems)
  const [filterModel, setFilterModel] = useState("")
  const [newItem, setNewItem] = useState({ modelId: "", partCode: "", partName: "", quantity: 1 })

  const filtered = filterModel ? items.filter((i) => i.modelId === filterModel) : items

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch("/api/bom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newItem),
    })
    const item: BomItem & { modelId: string } = await res.json()
    const model = models.find((m) => m.id === item.modelId)
    setItems((prev) => [...prev, { ...item, model: { code: model?.code ?? "" } }])
    setNewItem({ modelId: newItem.modelId, partCode: "", partName: "", quantity: 1 })
  }

  async function handleDelete(id: string) {
    await fetch(`/api/bom/${id}`, { method: "DELETE" })
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold">BOM 관리 ({items.length}건)</h1>
        <select
          value={filterModel}
          onChange={(e) => setFilterModel(e.target.value)}
          className="border rounded px-3 py-1.5 text-sm"
        >
          <option value="">전체 모델</option>
          {models.map((m) => <option key={m.id} value={m.id}>{m.code}</option>)}
        </select>
      </div>

      <form onSubmit={handleAdd} className="bg-white border rounded-lg p-4 mb-4 flex gap-3 items-end flex-wrap">
        <div>
          <label className="block text-xs font-medium mb-1">모델</label>
          <select
            value={newItem.modelId}
            onChange={(e) => setNewItem({ ...newItem, modelId: e.target.value })}
            className="border rounded px-2 py-1.5 text-sm w-32"
            required
          >
            <option value="">선택</option>
            {models.map((m) => <option key={m.id} value={m.id}>{m.code}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">부품코드</label>
          <input
            value={newItem.partCode}
            onChange={(e) => setNewItem({ ...newItem, partCode: e.target.value })}
            className="border rounded px-2 py-1.5 text-sm w-28"
            placeholder="HE-P001"
            required
          />
        </div>
        <div className="flex-1 min-w-40">
          <label className="block text-xs font-medium mb-1">부품명</label>
          <input
            value={newItem.partName}
            onChange={(e) => setNewItem({ ...newItem, partName: e.target.value })}
            className="border rounded px-2 py-1.5 text-sm w-full"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">수량</label>
          <input
            type="number"
            min={0.1}
            step={0.1}
            value={newItem.quantity}
            onChange={(e) => setNewItem({ ...newItem, quantity: Number(e.target.value) })}
            className="border rounded px-2 py-1.5 text-sm w-20"
            required
          />
        </div>
        <button type="submit" className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">
          추가
        </button>
      </form>

      <div className="bg-white border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-gray-600">모델</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">부품코드</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">부품명</th>
              <th className="px-3 py-2 text-center font-medium text-gray-600">수량</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id} className="border-b hover:bg-gray-50">
                <td className="px-3 py-1.5 font-mono text-xs text-blue-700">{item.model.code}</td>
                <td className="px-3 py-1.5 font-mono text-xs">{item.partCode}</td>
                <td className="px-3 py-1.5">{item.partName}</td>
                <td className="px-3 py-1.5 text-center">{item.quantity}</td>
                <td className="px-3 py-1.5 text-right">
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-xs text-red-500 hover:underline"
                  >
                    삭제
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
