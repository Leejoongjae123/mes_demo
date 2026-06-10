# MES 생산계획 — Plan 3: Field + Data (현장뷰 · 마스터데이터 · 엑셀 · KPI 체크)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **선행 조건:** Plan 1 (Foundation) + Plan 2 (UI Core) 완료 후 실행.

**Goal:** 현장작업자 공정뷰, 마스터 데이터(모델·BOM) CRUD, 엑셀 업로드/다운로드, 간트차트 기반 KPI 룰 체크 기능을 구현한다.

**Architecture:** 현장뷰는 Server Component로 오늘의 작업 목록을 렌더링하고 완료 체크는 Client Component로 처리. 엑셀은 SheetJS(xlsx)로 서버사이드 파싱/생성. KPI 체크는 스케줄 데이터를 분석해 룰 위반 여부를 배지로 표시.

**Tech Stack:** Next.js 16 App Router, Tailwind CSS v4, xlsx(SheetJS)

---

## 파일 구조 (이 플랜 범위)

```
app/
  process/[stage]/page.tsx
  master/models/page.tsx
  master/bom/page.tsx
  import/page.tsx
  api/
    bom/route.ts
    bom/[id]/route.ts
    models/[id]/route.ts
    import/route.ts
    export/route.ts
components/
  process/
    TodayTaskList.tsx
  master/
    ModelForm.tsx
    BomTable.tsx
  kpi/
    KpiCheckPanel.tsx
lib/
  excel/
    import.ts
    export.ts
```

---

### Task 1: 현장 공정뷰

**Files:**
- Create: `components/process/TodayTaskList.tsx`
- Create: `app/process/[stage]/page.tsx`

- [ ] **Step 1: `components/process/TodayTaskList.tsx`**

```typescript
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

  async function handleComplete(scheduleId: string) {
    setSaving(scheduleId)
    const now = new Date().toISOString()
    const res = await fetch(`/api/schedules/${scheduleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "COMPLETED",
        actualEnd: now,
      }),
    })
    if (res.ok) {
      setStatuses((prev) => ({ ...prev, [scheduleId]: "COMPLETED" }))
    }
    setSaving(null)
  }

  async function handleStart(scheduleId: string) {
    setSaving(scheduleId)
    const now = new Date().toISOString()
    const res = await fetch(`/api/schedules/${scheduleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "IN_PROGRESS", actualStart: now }),
    })
    if (res.ok) {
      setStatuses((prev) => ({ ...prev, [scheduleId]: "IN_PROGRESS" }))
    }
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
              {isCompleted && (
                <span className="text-green-600 text-sm font-medium">✓ 완료</span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 2: `app/process/[stage]/page.tsx`**

```typescript
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { TodayTaskList } from "@/components/process/TodayTaskList"

const STAGE_MAP: Record<string, string> = {
  core: "CORE",
  tank: "TANK",
  assembly: "ASSEMBLY",
}

const STAGE_LABELS: Record<string, string> = {
  core: "코어",
  tank: "탱크",
  assembly: "조립",
}

const ROLE_STAGE_MAP: Record<string, string> = {
  WORKER_CORE: "core",
  WORKER_TANK: "tank",
  WORKER_ASM: "assembly",
}

export default async function ProcessPage({
  params,
}: {
  params: Promise<{ stage: string }>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const { stage } = await params
  const dbStage = STAGE_MAP[stage]
  if (!dbStage) redirect("/dashboard")

  // 현장작업자는 자신의 공정만 접근
  const role = (session.user as { role?: string })?.role ?? ""
  if (role.startsWith("WORKER_") && ROLE_STAGE_MAP[role] !== stage) {
    redirect(`/process/${ROLE_STAGE_MAP[role]}`)
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  // 오늘 작업해야 할 스케줄 (오늘 범위 내에 있거나 진행 중)
  const schedules = await prisma.processSchedule.findMany({
    where: {
      stage: dbStage,
      status: { in: ["PENDING", "IN_PROGRESS"] },
      plannedStart: { lte: tomorrow },
      plannedEnd: { gte: today },
    },
    include: {
      order: { include: { model: true } },
    },
    orderBy: [{ order: { isUrgent: "desc" } }, { plannedStart: "asc" }],
  })

  const tasks = schedules.map((s) => ({
    id: s.id,
    orderNo: s.order.orderNo,
    modelCode: s.order.model.code,
    modelName: s.order.model.name,
    quantity: s.order.quantity,
    plannedStart: s.plannedStart.toISOString(),
    plannedEnd: s.plannedEnd.toISOString(),
    status: s.status,
    isUrgent: s.order.isUrgent,
  }))

  const completedToday = await prisma.processSchedule.count({
    where: {
      stage: dbStage,
      status: "COMPLETED",
      actualEnd: { gte: today, lt: tomorrow },
    },
  })

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold">{STAGE_LABELS[stage]} 공정</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {today.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
        </p>
      </div>

      <div className="flex gap-4 text-sm">
        <div className="bg-blue-50 border border-blue-200 rounded px-3 py-2">
          <span className="text-blue-600 font-semibold">{tasks.length}건</span>
          <span className="text-gray-500 ml-1">오늘 작업</span>
        </div>
        <div className="bg-green-50 border border-green-200 rounded px-3 py-2">
          <span className="text-green-600 font-semibold">{completedToday}건</span>
          <span className="text-gray-500 ml-1">오늘 완료</span>
        </div>
      </div>

      <TodayTaskList tasks={tasks} stage={stage} />
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add app/process/ components/process/
git commit -m "feat: add field worker process view with start/complete task actions"
```

---

### Task 2: 모델 기준정보 API + 페이지

**Files:**
- Create: `app/api/models/[id]/route.ts`
- Create: `components/master/ModelForm.tsx`
- Create: `app/master/models/page.tsx`

- [ ] **Step 1: `app/api/models/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  const body = await req.json()
  const model = await prisma.productModel.update({
    where: { id },
    data: {
      code: body.code,
      name: body.name,
      category: body.category,
      assemblyHours: Number(body.assemblyHours),
    },
  })
  return NextResponse.json(model)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  await prisma.productModel.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 2: `components/master/ModelForm.tsx`**

```typescript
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
```

- [ ] **Step 3: `app/master/models/page.tsx`**

```typescript
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ModelsClient } from "./ModelsClient"

export default async function ModelsPage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const models = await prisma.productModel.findMany({
    orderBy: { code: "asc" },
    include: { _count: { select: { orders: true, bomItems: true } } },
  })

  return (
    <div className="p-6">
      <ModelsClient models={models} />
    </div>
  )
}
```

- [ ] **Step 4: `app/master/models/ModelsClient.tsx`**

```typescript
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
        <ModelForm
          initial={editTarget}
          onClose={() => setShowForm(false)}
        />
      )}
    </>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add app/master/models/ app/api/models/ components/master/ModelForm.tsx
git commit -m "feat: add model master data CRUD page"
```

---

### Task 3: BOM 관리

**Files:**
- Create: `app/api/bom/route.ts`
- Create: `app/api/bom/[id]/route.ts`
- Create: `components/master/BomTable.tsx`
- Create: `app/master/bom/page.tsx`

- [ ] **Step 1: `app/api/bom/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const modelId = searchParams.get("modelId")
  const items = await prisma.bomItem.findMany({
    where: modelId ? { modelId } : undefined,
    include: { model: { select: { code: true } } },
    orderBy: { partCode: "asc" },
  })
  return NextResponse.json(items)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const body = await req.json()
  const item = await prisma.bomItem.create({
    data: {
      modelId: body.modelId,
      partCode: body.partCode,
      partName: body.partName,
      quantity: Number(body.quantity),
    },
  })
  return NextResponse.json(item, { status: 201 })
}
```

- [ ] **Step 2: `app/api/bom/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  await prisma.bomItem.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 3: `app/master/bom/page.tsx`**

```typescript
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { BomClient } from "./BomClient"

export default async function BomPage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const models = await prisma.productModel.findMany({ orderBy: { code: "asc" } })
  const items = await prisma.bomItem.findMany({
    include: { model: { select: { code: true } } },
    orderBy: [{ model: { code: "asc" } }, { partCode: "asc" }],
  })

  return (
    <div className="p-6">
      <BomClient models={models} initialItems={items} />
    </div>
  )
}
```

- [ ] **Step 4: `app/master/bom/BomClient.tsx`**

```typescript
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
    const item = await res.json()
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

      {/* 추가 폼 */}
      <form onSubmit={handleAdd} className="bg-white border rounded-lg p-4 mb-4 flex gap-3 items-end">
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
        <div className="flex-1">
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

      {/* 테이블 */}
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
```

- [ ] **Step 5: Commit**

```bash
git add app/master/bom/ app/api/bom/ components/master/
git commit -m "feat: add BOM management page with 600-item support"
```

---

### Task 4: 엑셀 Import/Export

**Files:**
- Create: `lib/excel/import.ts`
- Create: `lib/excel/export.ts`
- Create: `app/api/import/route.ts`
- Create: `app/api/export/route.ts`
- Create: `app/import/page.tsx`

- [ ] **Step 1: `lib/excel/import.ts`**

```typescript
import * as XLSX from "xlsx"

export interface OrderRow {
  orderNo: string
  modelCode: string
  quantity: number
  dueDate: string
  isUrgent: boolean
}

export interface ModelRow {
  code: string
  name: string
  category: string
  assemblyHours: number
}

export interface BomRow {
  modelCode: string
  partCode: string
  partName: string
  quantity: number
}

export function parseOrdersExcel(buffer: ArrayBuffer): OrderRow[] {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
  return rows.map((row) => ({
    orderNo: String(row["주문번호"] ?? row["orderNo"] ?? ""),
    modelCode: String(row["모델코드"] ?? row["modelCode"] ?? ""),
    quantity: Number(row["수량"] ?? row["quantity"] ?? 1),
    dueDate: String(row["납기일"] ?? row["dueDate"] ?? ""),
    isUrgent: Boolean(row["긴급"] ?? row["isUrgent"] ?? false),
  })).filter((r) => r.orderNo && r.modelCode)
}

export function parseModelsExcel(buffer: ArrayBuffer): ModelRow[] {
  const wb = XLSX.read(buffer, { type: "array" })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
  return rows.map((row) => ({
    code: String(row["코드"] ?? row["code"] ?? ""),
    name: String(row["모델명"] ?? row["name"] ?? ""),
    category: String(row["카테고리"] ?? row["category"] ?? "HE"),
    assemblyHours: Number(row["조립공수"] ?? row["assemblyHours"] ?? 8),
  })).filter((r) => r.code)
}

export function parseBomExcel(buffer: ArrayBuffer): BomRow[] {
  const wb = XLSX.read(buffer, { type: "array" })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
  return rows.map((row) => ({
    modelCode: String(row["모델코드"] ?? row["modelCode"] ?? ""),
    partCode: String(row["부품코드"] ?? row["partCode"] ?? ""),
    partName: String(row["부품명"] ?? row["partName"] ?? ""),
    quantity: Number(row["수량"] ?? row["quantity"] ?? 1),
  })).filter((r) => r.modelCode && r.partCode)
}
```

- [ ] **Step 2: `lib/excel/export.ts`**

```typescript
import * as XLSX from "xlsx"

export function createScheduleExcel(
  schedules: {
    orderNo: string
    modelCode: string
    stage: string
    plannedStart: Date
    plannedEnd: Date
    status: string
    dueDate: Date
  }[]
): Buffer {
  const data = schedules.map((s) => ({
    주문번호: s.orderNo,
    모델코드: s.modelCode,
    공정: s.stage,
    계획시작: s.plannedStart.toLocaleDateString("ko-KR"),
    계획종료: s.plannedEnd.toLocaleDateString("ko-KR"),
    납기일: s.dueDate.toLocaleDateString("ko-KR"),
    상태: s.status,
  }))

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(data)
  ws["!cols"] = [14,12,10,12,12,12,10].map((w) => ({ wch: w }))
  XLSX.utils.book_append_sheet(wb, ws, "생산계획")
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }))
}
```

- [ ] **Step 3: `app/api/export/route.ts`**

```typescript
import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createScheduleExcel } from "@/lib/excel/export"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const schedules = await prisma.processSchedule.findMany({
    include: { order: { include: { model: true } } },
    orderBy: [{ order: { dueDate: "asc" } }, { plannedStart: "asc" }],
  })

  const rows = schedules.map((s) => ({
    orderNo: s.order.orderNo,
    modelCode: s.order.model.code,
    stage: s.stage,
    plannedStart: s.plannedStart,
    plannedEnd: s.plannedEnd,
    dueDate: s.order.dueDate,
    status: s.status,
  }))

  const buffer = createScheduleExcel(rows)
  const filename = `schedule-${new Date().toISOString().slice(0, 10)}.xlsx`

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
```

- [ ] **Step 4: `app/api/import/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { parseOrdersExcel, parseBomExcel, parseModelsExcel } from "@/lib/excel/import"
import { scheduleBackward } from "@/lib/scheduler/backward"

export async function POST(req: NextRequest) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const formData = await req.formData()
  const type = formData.get("type") as string // "orders" | "models" | "bom"
  const file = formData.get("file") as File
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 })

  const buffer = await file.arrayBuffer()
  let created = 0

  if (type === "orders") {
    const rows = parseOrdersExcel(buffer)
    for (const row of rows) {
      const model = await prisma.productModel.findUnique({ where: { code: row.modelCode } })
      if (!model) continue
      const existing = await prisma.order.findUnique({ where: { orderNo: row.orderNo } })
      if (existing) continue

      const input = {
        orderId: "",
        modelAssemblyHours: model.assemblyHours,
        dueDate: new Date(row.dueDate),
        isUrgent: row.isUrgent,
      }
      const slots = scheduleBackward(input)

      await prisma.order.create({
        data: {
          orderNo: row.orderNo,
          modelId: model.id,
          quantity: row.quantity,
          dueDate: new Date(row.dueDate),
          isUrgent: row.isUrgent,
          status: row.isUrgent ? "URGENT" : "PENDING",
          schedules: {
            create: slots.map((s) => ({
              stage: s.stage,
              plannedStart: s.plannedStart,
              plannedEnd: s.plannedEnd,
              status: "PENDING",
            })),
          },
        },
      })
      created++
    }
  } else if (type === "models") {
    const rows = parseModelsExcel(buffer)
    for (const row of rows) {
      await prisma.productModel.upsert({
        where: { code: row.code },
        update: { name: row.name, category: row.category, assemblyHours: row.assemblyHours },
        create: row,
      })
      created++
    }
  } else if (type === "bom") {
    const rows = parseBomExcel(buffer)
    for (const row of rows) {
      const model = await prisma.productModel.findUnique({ where: { code: row.modelCode } })
      if (!model) continue
      await prisma.bomItem.create({
        data: { modelId: model.id, partCode: row.partCode, partName: row.partName, quantity: row.quantity },
      })
      created++
    }
  }

  return NextResponse.json({ ok: true, created })
}
```

- [ ] **Step 5: `app/import/page.tsx`**

```typescript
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

      {/* 업로드 */}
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

      {/* 다운로드 */}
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
```

- [ ] **Step 6: Commit**

```bash
git add lib/excel/ app/api/import/ app/api/export/ app/import/
git commit -m "feat: add excel import/export for orders, models, and BOM"
```

---

### Task 5: KPI 체크 패널

**Files:**
- Create: `components/kpi/KpiCheckPanel.tsx`
- Modify: `app/schedule/page.tsx` (KpiCheckPanel 추가)

> 간트차트 기준으로 주요 룰 준수 여부를 체크 배지로 표시한다.

- [ ] **Step 1: `components/kpi/KpiCheckPanel.tsx`**

```typescript
interface Schedule {
  id: string
  stage: string
  plannedStart: string
  plannedEnd: string
  status: string
}

interface Order {
  id: string
  orderNo: string
  isUrgent: boolean
  dueDate: string
  schedules: Schedule[]
}

interface KpiCheck {
  label: string
  pass: boolean
  detail: string
}

function runChecks(orders: Order[]): KpiCheck[] {
  const now = new Date()
  now.setHours(0, 0, 0, 0)

  // 룰 1: 납기 준수 — 조립 완료일이 납기일 이내
  const lateOrders = orders.filter((o) => {
    const asm = o.schedules.find((s) => s.stage === "ASSEMBLY")
    if (!asm) return false
    return new Date(asm.plannedEnd) > new Date(o.dueDate)
  })

  // 룰 2: 공정 선후관계 — CORE 완료 후 TANK, TANK 완료 후 ASSEMBLY
  const sequenceViolations = orders.filter((o) => {
    const core = o.schedules.find((s) => s.stage === "CORE")
    const tank = o.schedules.find((s) => s.stage === "TANK")
    const asm = o.schedules.find((s) => s.stage === "ASSEMBLY")
    if (!core || !tank || !asm) return false
    return (
      new Date(tank.plannedStart) < new Date(core.plannedEnd) ||
      new Date(asm.plannedStart) < new Date(tank.plannedEnd)
    )
  })

  // 룰 3: 긴급 주문 — 오늘부터 전방 전개 (코어 시작일 ≤ 오늘 + 1 영업일)
  const urgentDelayed = orders.filter((o) => {
    if (!o.isUrgent) return false
    const core = o.schedules.find((s) => s.stage === "CORE")
    if (!core) return false
    const diff = (new Date(core.plannedStart).getTime() - now.getTime()) / 86400000
    return diff > 3
  })

  // 룰 4: 코어 일일 중복 — 같은 날 2건 이상
  const coreDateMap = new Map<string, number>()
  for (const o of orders) {
    const core = o.schedules.find((s) => s.stage === "CORE")
    if (!core) continue
    const key = core.plannedStart.slice(0, 10)
    coreDateMap.set(key, (coreDateMap.get(key) ?? 0) + 1)
  }
  const coreConflictDays = [...coreDateMap.entries()].filter(([, cnt]) => cnt > 1)

  return [
    {
      label: "납기 준수",
      pass: lateOrders.length === 0,
      detail: lateOrders.length === 0
        ? "모든 주문이 납기일 내 완료 예정"
        : `${lateOrders.length}건 납기 초과 위험 (${lateOrders.map((o) => o.orderNo).slice(0, 3).join(", ")}${lateOrders.length > 3 ? "..." : ""})`,
    },
    {
      label: "공정 선후관계",
      pass: sequenceViolations.length === 0,
      detail: sequenceViolations.length === 0
        ? "모든 주문이 코어→탱크→조립 순서 준수"
        : `${sequenceViolations.length}건 순서 위반`,
    },
    {
      label: "긴급 주문 즉시 배정",
      pass: urgentDelayed.length === 0,
      detail: urgentDelayed.length === 0
        ? "모든 긴급 주문 즉시 배정됨"
        : `${urgentDelayed.length}건 긴급 주문 배정 지연`,
    },
    {
      label: "코어 라인 중복 없음",
      pass: coreConflictDays.length === 0,
      detail: coreConflictDays.length === 0
        ? "코어 라인 중복 배정 없음"
        : `${coreConflictDays.length}일 중복 배정 (${coreConflictDays.map(([d]) => d).slice(0, 3).join(", ")})`,
    },
  ]
}

export function KpiCheckPanel({ orders }: { orders: Order[] }) {
  const checks = runChecks(orders)
  const passCount = checks.filter((c) => c.pass).length

  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
        <h3 className="font-semibold text-sm">KPI 룰 체크</h3>
        <span className={`text-sm font-bold ${passCount === checks.length ? "text-green-600" : "text-red-500"}`}>
          {passCount}/{checks.length} 통과
        </span>
      </div>
      <div className="divide-y">
        {checks.map((c, i) => (
          <div key={i} className="px-4 py-3 flex items-start gap-3">
            <span className={`text-lg mt-0.5 ${c.pass ? "text-green-500" : "text-red-500"}`}>
              {c.pass ? "✓" : "✗"}
            </span>
            <div>
              <p className={`text-sm font-medium ${c.pass ? "text-gray-700" : "text-red-700"}`}>
                {c.label}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{c.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: `app/schedule/page.tsx` 에 KpiCheckPanel 추가**

`app/schedule/page.tsx` 에서 `<GanttChart />` 아래에 추가:

```typescript
import { KpiCheckPanel } from "@/components/kpi/KpiCheckPanel"
// ...
// return 내부, GanttChart 아래:
<KpiCheckPanel orders={serialized} />
```

- [ ] **Step 3: Commit**

```bash
git add components/kpi/ app/schedule/page.tsx
git commit -m "feat: add KPI rule check panel with 4 compliance checks"
```

---

### Task 6: 더미데이터 생성 버튼 + lib/seed-runner.ts

**Files:**
- Create: `lib/seed-runner.ts`

> Plan 1의 `app/api/seed/route.ts` 가 `@/lib/seed-runner` 를 import한다. 실제 시드 로직을 분리해 API에서 호출 가능하게 한다.

- [ ] **Step 1: `lib/seed-runner.ts` 작성**

```typescript
import { prisma } from "@/lib/prisma"
import { scheduleBackward } from "@/lib/scheduler/backward"

// 순환 참조 방지를 위해 prisma/seed.ts 의 로직을 그대로 복사
// (prisma/seed.ts 는 ts-node 직접 실행용, 이 파일은 Next.js 런타임용)

function subtractBusinessDays(date: Date, days: number): Date {
  const result = new Date(date)
  let subtracted = 0
  while (subtracted < days) {
    result.setDate(result.getDate() - 1)
    const dow = result.getDay()
    if (dow !== 0 && dow !== 6) subtracted++
  }
  return result
}

function addBizDays(date: Date, days: number): Date {
  const result = new Date(date)
  let added = 0
  while (added < days) {
    result.setDate(result.getDate() + 1)
    const dow = result.getDay()
    if (dow !== 0 && dow !== 6) added++
  }
  return result
}

const MODELS = [
  { code: "HE-200", name: "열교환기 HE-200", category: "HE", assemblyHours: 4 },
  { code: "HE-300", name: "열교환기 HE-300", category: "HE", assemblyHours: 6 },
  { code: "HE-400", name: "열교환기 HE-400", category: "HE", assemblyHours: 8 },
  { code: "HE-500", name: "열교환기 HE-500", category: "HE", assemblyHours: 10 },
  { code: "HE-600", name: "열교환기 HE-600", category: "HE", assemblyHours: 12 },
  { code: "HE-700", name: "열교환기 HE-700", category: "HE", assemblyHours: 14 },
  { code: "HE-800", name: "열교환기 HE-800", category: "HE", assemblyHours: 16 },
  { code: "CH-300", name: "냉각기 CH-300", category: "CH", assemblyHours: 6 },
  { code: "CH-400", name: "냉각기 CH-400", category: "CH", assemblyHours: 8 },
  { code: "CH-500", name: "냉각기 CH-500", category: "CH", assemblyHours: 10 },
  { code: "AHU-200", name: "공조기 AHU-200", category: "AHU", assemblyHours: 4 },
  { code: "AHU-300", name: "공조기 AHU-300", category: "AHU", assemblyHours: 6 },
  { code: "AHU-400", name: "공조기 AHU-400", category: "AHU", assemblyHours: 8 },
  { code: "HE-250", name: "열교환기 HE-250", category: "HE", assemblyHours: 5 },
  { code: "HE-350", name: "열교환기 HE-350", category: "HE", assemblyHours: 7 },
  { code: "CH-350", name: "냉각기 CH-350", category: "CH", assemblyHours: 7 },
  { code: "CH-450", name: "냉각기 CH-450", category: "CH", assemblyHours: 9 },
  { code: "AHU-250", name: "공조기 AHU-250", category: "AHU", assemblyHours: 5 },
  { code: "AHU-350", name: "공조기 AHU-350", category: "AHU", assemblyHours: 7 },
  { code: "HE-450", name: "열교환기 HE-450", category: "HE", assemblyHours: 9 },
]

const PARTS: Record<string, string[]> = {
  HE: ["냉각핀", "튜브번들", "쉘", "배플플레이트", "헤더박스", "노즐", "타이로드", "개스킷", "플랜지", "볼트너트"],
  CH: ["증발기코일", "응축기코일", "팽창밸브", "압축기마운팅", "냉매배관", "필터드라이어", "사이트글라스", "압력게이지", "온도센서", "드레인판"],
  AHU: ["에어필터", "코일하우징", "팬모터", "벨트풀리", "댐퍼", "에어덕트연결구", "점검패널", "절연재", "센서브라켓", "전선관"],
}

export async function runSeed() {
  await prisma.processSchedule.deleteMany()
  await prisma.order.deleteMany()
  await prisma.bomItem.deleteMany()
  await prisma.productModel.deleteMany()

  const createdModels = await Promise.all(
    MODELS.map((m) => prisma.productModel.create({ data: m }))
  )

  const bomData = createdModels.flatMap((model) => {
    const parts = PARTS[model.category] ?? PARTS["HE"]
    return Array.from({ length: 30 }, (_, i) => ({
      modelId: model.id,
      partCode: `${model.category}-P${String(i + 1).padStart(3, "0")}`,
      partName: parts[i % parts.length] + ` (${model.code})`,
      quantity: Math.round((Math.random() * 9 + 1) * 10) / 10,
    }))
  })
  await prisma.bomItem.createMany({ data: bomData })

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let i = 0; i < 50; i++) {
    const model = createdModels[i % createdModels.length]
    const dueDays = 5 + Math.floor(Math.random() * 14)
    const dueDate = addBizDays(today, dueDays)
    const isUrgent = i >= 45

    const order = await prisma.order.create({
      data: {
        orderNo: `ORD-${new Date().getFullYear()}-${String(i + 1).padStart(3, "0")}`,
        modelId: model.id,
        quantity: Math.floor(Math.random() * 5) + 1,
        dueDate,
        isUrgent,
        status: isUrgent ? "URGENT" : "PENDING",
      },
    })

    const asmDays = Math.ceil(model.assemblyHours / 8)
    const asmEnd = new Date(dueDate)
    const asmStart = subtractBusinessDays(asmEnd, asmDays - 1)
    const tankEnd = subtractBusinessDays(asmStart, 1)
    const tankStart = subtractBusinessDays(tankEnd, 1)
    const coreEnd = subtractBusinessDays(tankStart, 1)
    const coreStart = subtractBusinessDays(coreEnd, 1)

    await prisma.processSchedule.createMany({
      data: [
        { orderId: order.id, stage: "CORE", plannedStart: coreStart, plannedEnd: coreEnd, status: "PENDING" },
        { orderId: order.id, stage: "TANK", plannedStart: tankStart, plannedEnd: tankEnd, status: "PENDING" },
        { orderId: order.id, stage: "ASSEMBLY", plannedStart: asmStart, plannedEnd: asmEnd, status: "PENDING" },
      ],
    })
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/seed-runner.ts
git commit -m "feat: extract seed logic to lib/seed-runner for API use"
```

---

## 최종 검증 체크리스트

전체 3개 플랜 완료 후 다음 데모 시나리오를 실행한다:

- [ ] `npm run dev` — 빌드 에러 없음
- [ ] `npx prisma studio` — 5개 테이블 데이터 확인
- [ ] `POST /api/seed` → 50건 주문 + 150개 스케줄 생성
- [ ] `/schedule` → 간트차트에 코어/탱크/조립 바 렌더링
- [ ] `/schedule` → KPI 체크 패널 4종 룰 결과 표시
- [ ] `/schedule/new` → 긴급 주문 등록 → 충돌 경고 → 강제 등록
- [ ] `/schedule/[id]` → 날짜 수정 저장 → 연쇄 재계산 확인
- [ ] `/dashboard` → KPI 4종 카드, 부하 차트 렌더링
- [ ] `/process/core` → 오늘 코어 작업 목록, 완료 체크 동작
- [ ] `/master/models` → 모델 추가/수정 동작
- [ ] `/master/bom` → 모델별 BOM 필터, 항목 추가/삭제
- [ ] `/import` → .xlsx 주문 업로드 → 성공 메시지
- [ ] `/import` → 스케줄 다운로드 → .xlsx 파일 저장
- [ ] exec@demo.com 로그인 → 대시보드만 접근, 사이드바 제한 확인
- [ ] core@demo.com 로그인 → `/process/core` 자동 이동

---

**플랜 완료.** 3개 플랜 파일:
- `docs/superpowers/plans/2026-06-09-mes-foundation.md` — DB · Auth · Seed · 스케줄러 엔진
- `docs/superpowers/plans/2026-06-09-mes-ui-core.md` — 간트차트 · 스케줄 페이지 · 대시보드
- `docs/superpowers/plans/2026-06-09-mes-field-data.md` — 현장뷰 · 마스터데이터 · 엑셀 · KPI 체크
