"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"

interface ProductModel {
  id?: string
  code: string
  name: string
  category: string
  assemblyHours: number
}

interface Props {
  initial?: ProductModel
  onClose: () => void
}

export function ModelForm({ initial, onClose }: Props) {
  const router = useRouter()
  const [form, setForm] = useState<ProductModel>(
    initial ?? { code: "", name: "", category: "HE", assemblyHours: 8 }
  )
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    if (form.id) {
      await fetch(`/api/models/${form.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
    } else {
      await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
    }
    setSaving(false)
    router.refresh()
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <form onSubmit={handleSubmit} className="bg-white rounded-lg p-6 w-96 space-y-4 shadow-xl">
        <h2 className="font-bold text-lg">{form.id ? "모델 수정" : "모델 추가"}</h2>
        <div>
          <label className="block text-sm font-medium mb-1">모델 코드</label>
          <input
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            className="w-full border rounded px-3 py-2 text-sm"
            placeholder="HE-200"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">모델명</label>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full border rounded px-3 py-2 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">카테고리</label>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full border rounded px-3 py-2 text-sm"
          >
            {["HE", "CH", "AHU"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">조립 표준공수 (시간)</label>
          <input
            type="number"
            min={1}
            step={0.5}
            value={form.assemblyHours}
            onChange={(e) => setForm({ ...form, assemblyHours: Number(e.target.value) })}
            className="w-full border rounded px-3 py-2 text-sm"
            required
          />
        </div>
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="flex-1 border rounded py-2 text-sm">취소</button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 bg-blue-600 text-white rounded py-2 text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            저장
          </button>
        </div>
      </form>
    </div>
  )
}
