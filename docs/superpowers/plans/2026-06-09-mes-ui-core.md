# MES 생산계획 — Plan 2: UI Core (간트차트 · 스케줄 페이지 · 대시보드)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **선행 조건:** Plan 1 (Foundation) 완료 후 실행할 것.

**Goal:** CSS Grid 기반 간트차트, 주문 목록/등록/상세 페이지, 경영진 KPI 대시보드를 구현한다.

**Architecture:** 모든 페이지는 Next.js App Router Server Component로 초기 데이터를 fetch하고, 인터랙션이 필요한 부분만 `"use client"` Client Component로 분리한다. 간트차트는 CSS Grid + 절대 위치 방식으로 직접 구현한다.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS v4, Recharts

---

## 파일 구조 (이 플랜 범위)

```
components/
  gantt/
    GanttChart.tsx        # 간트 메인 (CSS Grid)
    GanttBar.tsx          # 공정 바
    GanttHeader.tsx       # 날짜 헤더
  schedule/
    OrderTable.tsx        # 주문 목록 테이블
    StatusBadge.tsx       # 상태 배지
    ConflictAlert.tsx     # 충돌 경고
  dashboard/
    KpiCard.tsx
    LoadChart.tsx         # 공정 부하율 (Recharts)
    OrderFeed.tsx
  ui/
    RoleGuard.tsx
app/
  layout.tsx              # 루트 레이아웃 + 사이드바
  dashboard/page.tsx
  schedule/page.tsx
  schedule/new/page.tsx
  schedule/[id]/page.tsx
  api/models/route.ts     # 모델 목록 조회
```

---

### Task 1: 루트 레이아웃 + 사이드바 네비게이션

**Files:**
- Modify: `app/layout.tsx`
- Create: `components/ui/Sidebar.tsx`
- Create: `components/ui/RoleGuard.tsx`

- [ ] **Step 1: `components/ui/RoleGuard.tsx`**

```typescript
"use client"
import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"

interface Props {
  allowedRoles: string[]
  children: React.ReactNode
}

export function RoleGuard({ allowedRoles, children }: Props) {
  const { data: session, status } = useSession()
  if (status === "loading") return <div className="p-8 text-gray-400">로딩 중...</div>
  const role = (session?.user as { role?: string })?.role ?? ""
  if (!allowedRoles.includes(role)) {
    return <div className="p-8 text-red-500">접근 권한이 없습니다.</div>
  }
  return <>{children}</>
}
```

- [ ] **Step 2: `components/ui/Sidebar.tsx`**

```typescript
"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"

const NAV_ITEMS = [
  { href: "/dashboard",      label: "대시보드",    roles: ["MANAGER","EXECUTIVE"] },
  { href: "/schedule",       label: "생산계획",    roles: ["MANAGER"] },
  { href: "/process/core",   label: "코어 공정",   roles: ["MANAGER","WORKER_CORE"] },
  { href: "/process/tank",   label: "탱크 공정",   roles: ["MANAGER","WORKER_TANK"] },
  { href: "/process/assembly", label: "조립 공정", roles: ["MANAGER","WORKER_ASM"] },
  { href: "/master/models",  label: "모델 기준정보", roles: ["MANAGER"] },
  { href: "/master/bom",     label: "BOM 관리",   roles: ["MANAGER"] },
  { href: "/import",         label: "엑셀 연동",   roles: ["MANAGER"] },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = (session?.user as { role?: string })?.role ?? ""

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role))

  return (
    <aside className="w-56 bg-gray-900 text-white flex flex-col min-h-screen">
      <div className="px-4 py-5 border-b border-gray-700">
        <h1 className="text-sm font-bold text-blue-400">MES 생산계획</h1>
        <p className="text-xs text-gray-400 mt-1">{session?.user?.name}</p>
      </div>
      <nav className="flex-1 py-4">
        {visibleItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`block px-4 py-2.5 text-sm transition-colors ${
              pathname.startsWith(item.href)
                ? "bg-blue-600 text-white"
                : "text-gray-300 hover:bg-gray-800"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="m-4 text-xs text-gray-400 hover:text-white"
      >
        로그아웃
      </button>
    </aside>
  )
}
```

- [ ] **Step 3: `app/layout.tsx` 수정 — 사이드바 + SessionProvider**

```typescript
import type { Metadata } from "next"
import "./globals.css"
import { SessionProvider } from "next-auth/react"
import { Sidebar } from "@/components/ui/Sidebar"
import { auth } from "@/lib/auth"

export const metadata: Metadata = {
  title: "MES 생산계획 시스템",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  const isAuthPage = false // middleware가 처리

  return (
    <html lang="ko">
      <body>
        <SessionProvider session={session}>
          <div className="flex">
            {session && <Sidebar />}
            <main className="flex-1 bg-gray-50 min-h-screen">{children}</main>
          </div>
        </SessionProvider>
      </body>
    </html>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add components/ui/ app/layout.tsx
git commit -m "feat: add sidebar navigation with role-based visibility"
```

---

### Task 2: StatusBadge + 공통 UI 컴포넌트

**Files:**
- Create: `components/schedule/StatusBadge.tsx`
- Create: `components/schedule/ConflictAlert.tsx`

- [ ] **Step 1: `components/schedule/StatusBadge.tsx`**

```typescript
const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING:     { label: "대기",   className: "bg-gray-100 text-gray-700" },
  IN_PROGRESS: { label: "진행",   className: "bg-blue-100 text-blue-700" },
  COMPLETED:   { label: "완료",   className: "bg-green-100 text-green-700" },
  DELAYED:     { label: "지연",   className: "bg-red-100 text-red-700" },
  URGENT:      { label: "긴급",   className: "bg-orange-100 text-orange-700" },
}

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? { label: status, className: "bg-gray-100 text-gray-600" }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  )
}
```

- [ ] **Step 2: `components/schedule/ConflictAlert.tsx`**

```typescript
interface Conflict {
  stage: string
  conflictingOrderId: string
}

export function ConflictAlert({ conflicts }: { conflicts: Conflict[] }) {
  if (conflicts.length === 0) return null
  return (
    <div className="border border-red-300 bg-red-50 rounded p-3 text-sm text-red-700">
      <strong>⚠ 일정 충돌 감지</strong>
      <ul className="mt-1 list-disc list-inside">
        {conflicts.map((c, i) => (
          <li key={i}>
            {c.stage} 공정 — 주문 {c.conflictingOrderId.slice(-6)}과 중복
          </li>
        ))}
      </ul>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add components/schedule/
git commit -m "feat: add status badge and conflict alert components"
```

---

### Task 3: 간트차트 컴포넌트

**Files:**
- Create: `components/gantt/GanttHeader.tsx`
- Create: `components/gantt/GanttBar.tsx`
- Create: `components/gantt/GanttChart.tsx`

> 영업일 14일 범위, CSS Grid (열 = 1 영업일), 바는 `grid-column` 으로 위치 지정

- [ ] **Step 1: `components/gantt/GanttHeader.tsx`**

```typescript
import { countBusinessDays } from "@/lib/scheduler/businessDays"

interface Props {
  startDate: Date
  totalDays: number
}

function getBusinessDayDates(start: Date, count: number): Date[] {
  const dates: Date[] = []
  const current = new Date(start)
  while (dates.length < count) {
    const dow = current.getDay()
    if (dow !== 0 && dow !== 6) dates.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }
  return dates
}

const DOW_KO = ["일", "월", "화", "수", "목", "금", "토"]

export function GanttHeader({ startDate, totalDays }: Props) {
  const dates = getBusinessDayDates(startDate, totalDays)
  return (
    <>
      {dates.map((d, i) => {
        const isToday = d.toDateString() === new Date().toDateString()
        return (
          <div
            key={i}
            className={`text-center text-xs py-1 border-r border-gray-200 ${
              isToday ? "bg-blue-50 font-bold text-blue-700" : "text-gray-500"
            }`}
          >
            <div>{`${d.getMonth() + 1}/${d.getDate()}`}</div>
            <div className="text-gray-400">{DOW_KO[d.getDay()]}</div>
          </div>
        )
      })}
    </>
  )
}

export { getBusinessDayDates }
```

- [ ] **Step 2: `components/gantt/GanttBar.tsx`**

```typescript
interface Props {
  colStart: number  // 1-based grid column
  colEnd: number    // exclusive
  stage: string
  label: string
  isConflict?: boolean
  isUrgent?: boolean
}

const STAGE_COLORS: Record<string, string> = {
  CORE:     "bg-blue-500",
  TANK:     "bg-emerald-500",
  ASSEMBLY: "bg-amber-500",
}

export function GanttBar({ colStart, colEnd, stage, label, isConflict, isUrgent }: Props) {
  if (colStart >= colEnd) return null
  const baseColor = isConflict ? "bg-red-500" : (STAGE_COLORS[stage] ?? "bg-gray-400")
  return (
    <div
      style={{ gridColumn: `${colStart} / ${colEnd}` }}
      className={`${baseColor} text-white text-xs rounded mx-0.5 my-1 px-1.5 py-0.5 truncate flex items-center gap-1`}
      title={label}
    >
      {isUrgent && <span className="text-orange-200">⚡</span>}
      <span className="truncate">{label}</span>
    </div>
  )
}
```

- [ ] **Step 3: `components/gantt/GanttChart.tsx`**

```typescript
"use client"
import { useMemo, useState } from "react"
import { GanttHeader, getBusinessDayDates } from "./GanttHeader"
import { GanttBar } from "./GanttBar"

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
  status: string
  isUrgent: boolean
  model: { code: string; name: string }
  schedules: Schedule[]
}

interface Props {
  orders: Order[]
  conflicts?: Set<string>  // scheduleId
}

const TOTAL_DAYS = 14

export function GanttChart({ orders, conflicts = new Set() }: Props) {
  const [offset, setOffset] = useState(0) // 날짜 이동 (영업일 단위)

  const startDate = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    // offset 적용
    let d = new Date(today)
    if (offset > 0) {
      let added = 0
      while (added < offset) {
        d.setDate(d.getDate() + 1)
        if (d.getDay() !== 0 && d.getDay() !== 6) added++
      }
    } else if (offset < 0) {
      let subtracted = 0
      while (subtracted < Math.abs(offset)) {
        d.setDate(d.getDate() - 1)
        if (d.getDay() !== 0 && d.getDay() !== 6) subtracted++
      }
    }
    return d
  }, [offset])

  const businessDays = useMemo(() => getBusinessDayDates(startDate, TOTAL_DAYS), [startDate])

  function dateToCol(dateStr: string): number {
    const d = new Date(dateStr)
    d.setHours(0, 0, 0, 0)
    for (let i = 0; i < businessDays.length; i++) {
      if (businessDays[i].getTime() === d.getTime()) return i + 2 // +2: row label col
    }
    // 범위 밖
    if (d < businessDays[0]) return 2
    if (d > businessDays[businessDays.length - 1]) return TOTAL_DAYS + 3
    return -1
  }

  const STAGES: { stage: string; label: string }[] = [
    { stage: "CORE", label: "코어" },
    { stage: "TANK", label: "탱크" },
    { stage: "ASSEMBLY", label: "조립" },
  ]

  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      {/* 툴바 */}
      <div className="flex items-center justify-between px-4 py-2 border-b bg-gray-50">
        <h2 className="font-semibold text-sm text-gray-700">간트차트</h2>
        <div className="flex gap-2 text-sm">
          <button onClick={() => setOffset((o) => o - 5)} className="px-2 py-1 border rounded hover:bg-gray-100">◀ 5일</button>
          <button onClick={() => setOffset(0)} className="px-2 py-1 border rounded hover:bg-gray-100">오늘</button>
          <button onClick={() => setOffset((o) => o + 5)} className="px-2 py-1 border rounded hover:bg-gray-100">5일 ▶</button>
        </div>
        <div className="flex gap-3 text-xs text-gray-500">
          {[["bg-blue-500","코어"],["bg-emerald-500","탱크"],["bg-amber-500","조립"]].map(([c,l]) => (
            <span key={l} className="flex items-center gap-1">
              <span className={`inline-block w-3 h-3 rounded ${c}`} />{l}
            </span>
          ))}
        </div>
      </div>

      {/* 스크롤 컨테이너 */}
      <div className="overflow-x-auto">
        {/* 날짜 헤더 행 */}
        <div
          className="grid border-b"
          style={{ gridTemplateColumns: `200px repeat(${TOTAL_DAYS}, minmax(40px,1fr))` }}
        >
          <div className="text-xs text-gray-500 px-3 py-1 font-medium">주문 / 공정</div>
          <GanttHeader startDate={startDate} totalDays={TOTAL_DAYS} />
        </div>

        {/* 공정 행 (stage별 row) */}
        {STAGES.map(({ stage, label }) => (
          <div key={stage}>
            {/* 공정 구분 헤더 */}
            <div className="bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 border-b">
              {label} 공정
            </div>
            {orders.map((order) => {
              const sched = order.schedules.find((s) => s.stage === stage)
              if (!sched) return null
              const colStart = dateToCol(sched.plannedStart)
              const colEnd = dateToCol(sched.plannedEnd) + 1
              const isConflict = conflicts.has(sched.id)

              return (
                <div
                  key={order.id}
                  className="grid border-b hover:bg-gray-50"
                  style={{ gridTemplateColumns: `200px repeat(${TOTAL_DAYS}, minmax(40px,1fr))` }}
                >
                  <div className="px-3 py-1 text-xs text-gray-700 truncate border-r flex items-center gap-1">
                    {order.isUrgent && <span className="text-orange-500">⚡</span>}
                    <span className="font-mono">{order.orderNo}</span>
                    <span className="text-gray-400 truncate">{order.model.code}</span>
                  </div>
                  <GanttBar
                    colStart={colStart}
                    colEnd={colEnd}
                    stage={stage}
                    label={`${order.orderNo} · ${order.model.code}`}
                    isConflict={isConflict}
                    isUrgent={order.isUrgent}
                  />
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add components/gantt/
git commit -m "feat: implement CSS Grid Gantt chart with stage rows and business day columns"
```

---

### Task 4: 주문 목록 테이블

**Files:**
- Create: `components/schedule/OrderTable.tsx`

- [ ] **Step 1: `components/schedule/OrderTable.tsx`**

```typescript
"use client"
import Link from "next/link"
import { StatusBadge } from "./StatusBadge"

interface Order {
  id: string
  orderNo: string
  status: string
  isUrgent: boolean
  quantity: number
  dueDate: string
  model: { code: string; name: string }
  schedules: { stage: string; plannedStart: string; plannedEnd: string; status: string }[]
}

interface Props {
  orders: Order[]
  onStatusChange?: (id: string, status: string) => void
}

export function OrderTable({ orders, onStatusChange }: Props) {
  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b">
          <tr>
            <th className="px-3 py-2 text-left font-medium text-gray-600">주문번호</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">모델</th>
            <th className="px-3 py-2 text-center font-medium text-gray-600">수량</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">납기일</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">코어</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">탱크</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">조립</th>
            <th className="px-3 py-2 text-center font-medium text-gray-600">상태</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const core = order.schedules.find((s) => s.stage === "CORE")
            const tank = order.schedules.find((s) => s.stage === "TANK")
            const asm = order.schedules.find((s) => s.stage === "ASSEMBLY")
            const dueDate = new Date(order.dueDate)
            const isOverdue = dueDate < new Date() && order.status !== "COMPLETED"

            return (
              <tr key={order.id} className="border-b hover:bg-gray-50">
                <td className="px-3 py-2 font-mono text-xs">
                  {order.isUrgent && <span className="text-orange-500 mr-1">⚡</span>}
                  {order.orderNo}
                </td>
                <td className="px-3 py-2">
                  <div className="font-medium">{order.model.code}</div>
                  <div className="text-xs text-gray-400">{order.model.name}</div>
                </td>
                <td className="px-3 py-2 text-center">{order.quantity}</td>
                <td className={`px-3 py-2 text-xs ${isOverdue ? "text-red-600 font-bold" : ""}`}>
                  {dueDate.toLocaleDateString("ko-KR")}
                </td>
                <td className="px-3 py-2 text-xs text-gray-500">
                  {core ? new Date(core.plannedStart).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) : "-"}
                </td>
                <td className="px-3 py-2 text-xs text-gray-500">
                  {tank ? new Date(tank.plannedStart).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) : "-"}
                </td>
                <td className="px-3 py-2 text-xs text-gray-500">
                  {asm ? new Date(asm.plannedStart).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) : "-"}
                </td>
                <td className="px-3 py-2 text-center">
                  <StatusBadge status={order.status} />
                </td>
                <td className="px-3 py-2">
                  <Link href={`/schedule/${order.id}`} className="text-blue-600 text-xs hover:underline">
                    상세
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/schedule/OrderTable.tsx
git commit -m "feat: add order table with schedule dates and status"
```

---

### Task 5: 생산계획 페이지 (간트차트 + 주문 목록)

**Files:**
- Create: `app/schedule/page.tsx`

- [ ] **Step 1: `app/schedule/page.tsx`**

```typescript
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { GanttChart } from "@/components/gantt/GanttChart"
import { OrderTable } from "@/components/schedule/OrderTable"
import Link from "next/link"

export default async function SchedulePage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const orders = await prisma.order.findMany({
    include: {
      model: true,
      schedules: { orderBy: { plannedStart: "asc" } },
    },
    orderBy: { dueDate: "asc" },
  })

  const serialized = orders.map((o) => ({
    ...o,
    dueDate: o.dueDate.toISOString(),
    createdAt: o.createdAt.toISOString(),
    schedules: o.schedules.map((s) => ({
      ...s,
      plannedStart: s.plannedStart.toISOString(),
      plannedEnd: s.plannedEnd.toISOString(),
      actualStart: s.actualStart?.toISOString() ?? null,
      actualEnd: s.actualEnd?.toISOString() ?? null,
    })),
  }))

  const delayedCount = orders.filter(
    (o) => o.dueDate < new Date() && o.status !== "COMPLETED"
  ).length

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">생산계획</h1>
          {delayedCount > 0 && (
            <p className="text-sm text-red-500 mt-0.5">⚠ 납기 지연 위험 {delayedCount}건</p>
          )}
        </div>
        <div className="flex gap-2">
          <Link
            href="/schedule/new"
            className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
          >
            + 신규 주문 등록
          </Link>
        </div>
      </div>

      <GanttChart orders={serialized} />

      <div>
        <h2 className="font-semibold text-gray-700 mb-2">주문 목록 ({orders.length}건)</h2>
        <OrderTable orders={serialized} />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add app/schedule/page.tsx
git commit -m "feat: add schedule page with gantt chart and order table"
```

---

### Task 6: 신규 주문 등록 페이지

**Files:**
- Create: `app/schedule/new/page.tsx`
- Create: `app/api/models/route.ts`

- [ ] **Step 1: `app/api/models/route.ts`**

```typescript
import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const models = await prisma.productModel.findMany({ orderBy: { code: "asc" } })
  return NextResponse.json(models)
}

export async function POST(req: Request) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const body = await req.json()
  const model = await prisma.productModel.create({ data: body })
  return NextResponse.json(model, { status: 201 })
}
```

- [ ] **Step 2: `app/schedule/new/page.tsx`**

```typescript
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

interface Conflict { stage: string; conflictingOrderId: string }

export default function NewOrderPage() {
  const router = useRouter()
  const [models, setModels] = useState<ProductModel[]>([])
  const [modelId, setModelId] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [dueDate, setDueDate] = useState("")
  const [isUrgent, setIsUrgent] = useState(false)
  const [conflicts, setConflicts] = useState<Conflict[]>([])
  const [preview, setPreview] = useState<{ stage: string; plannedStart: string; plannedEnd: string }[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch("/api/models").then((r) => r.json()).then(setModels)
  }, [])

  async function handleSubmit(e: React.FormEvent, force = false) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modelId, quantity, dueDate, isUrgent, force }),
    })
    const data = await res.json()
    setLoading(false)
    if (data.preview) {
      setConflicts(data.conflicts)
      setPreview(data.slots)
    } else if (data.id) {
      router.push("/schedule")
    }
  }

  const selectedModel = models.find((m) => m.id === modelId)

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

        {/* 일정 미리보기 */}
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
```

- [ ] **Step 3: Commit**

```bash
git add app/schedule/new/ app/api/models/
git commit -m "feat: add new order registration page with conflict preview"
```

---

### Task 7: 주문 상세 / 수동 일정 조정 페이지

**Files:**
- Create: `app/schedule/[id]/page.tsx`

- [ ] **Step 1: `app/schedule/[id]/page.tsx`**

```typescript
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
    fetch(`/api/orders/${id}`).then((r) => r.json()).then((data) => {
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
      setConflicts(data.conflicts)
    } else {
      // 갱신
      fetch(`/api/orders/${id}`).then((r) => r.json()).then(setOrder)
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

      {/* 주문 정보 */}
      <div className="bg-white rounded-lg border p-4 grid grid-cols-2 gap-3 text-sm">
        <div><span className="text-gray-500">모델:</span> {order.model.code} — {order.model.name}</div>
        <div><span className="text-gray-500">수량:</span> {order.quantity}대</div>
        <div><span className="text-gray-500">조립공수:</span> {order.model.assemblyHours}h</div>
        <div><span className="text-gray-500">납기일:</span> {new Date(order.dueDate).toLocaleDateString("ko-KR")}</div>
      </div>

      {/* 공정별 일정 수동 조정 */}
      <div className="bg-white rounded-lg border overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b font-semibold text-sm">공정 일정 수동 조정</div>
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

      <button
        onClick={handleDelete}
        className="text-sm text-red-500 hover:underline"
      >
        주문 삭제
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add app/schedule/
git commit -m "feat: add order detail page with manual schedule adjustment"
```

---

### Task 8: 대시보드 KPI 컴포넌트

**Files:**
- Create: `components/dashboard/KpiCard.tsx`
- Create: `components/dashboard/LoadChart.tsx`
- Create: `components/dashboard/OrderFeed.tsx`

- [ ] **Step 1: Recharts 설치**

```bash
npm install recharts
```

- [ ] **Step 2: `components/dashboard/KpiCard.tsx`**

```typescript
interface Props {
  label: string
  value: string | number
  sub?: string
  accent?: "green" | "red" | "blue" | "orange"
}

const ACCENT_CLASSES: Record<string, string> = {
  green:  "border-l-green-500 bg-green-50",
  red:    "border-l-red-500 bg-red-50",
  blue:   "border-l-blue-500 bg-blue-50",
  orange: "border-l-orange-500 bg-orange-50",
}

export function KpiCard({ label, value, sub, accent = "blue" }: Props) {
  return (
    <div className={`border-l-4 rounded-lg p-4 ${ACCENT_CLASSES[accent]}`}>
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}
```

- [ ] **Step 3: `components/dashboard/LoadChart.tsx`**

```typescript
"use client"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts"

interface LoadData {
  date: string
  CORE: number
  TANK: number
  ASSEMBLY: number
}

export function LoadChart({ data }: { data: LoadData[] }) {
  return (
    <div className="bg-white rounded-lg border p-4">
      <h3 className="font-semibold text-sm text-gray-700 mb-3">일별 공정 부하 (건수)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine y={5} stroke="#ef4444" strokeDasharray="4 4" label={{ value: "과부하", fill: "#ef4444", fontSize: 10 }} />
          <Bar dataKey="CORE" name="코어" fill="#3b82f6" radius={[2,2,0,0]} />
          <Bar dataKey="TANK" name="탱크" fill="#10b981" radius={[2,2,0,0]} />
          <Bar dataKey="ASSEMBLY" name="조립" fill="#f59e0b" radius={[2,2,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
```

- [ ] **Step 4: `components/dashboard/OrderFeed.tsx`**

```typescript
import { StatusBadge } from "@/components/schedule/StatusBadge"
import Link from "next/link"

interface Order {
  id: string
  orderNo: string
  status: string
  isUrgent: boolean
  dueDate: string
  model: { code: string }
}

export function OrderFeed({ orders }: { orders: Order[] }) {
  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b font-semibold text-sm">최근 주문 현황</div>
      <ul className="divide-y">
        {orders.slice(0, 10).map((o) => (
          <li key={o.id} className="px-4 py-2.5 flex items-center justify-between hover:bg-gray-50">
            <div className="flex items-center gap-2 text-sm">
              {o.isUrgent && <span className="text-orange-500 text-xs">⚡</span>}
              <Link href={`/schedule/${o.id}`} className="font-mono text-xs hover:underline text-blue-600">
                {o.orderNo}
              </Link>
              <span className="text-gray-500 text-xs">{o.model.code}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400">
                {new Date(o.dueDate).toLocaleDateString("ko-KR", { month: "short", day: "numeric" })}
              </span>
              <StatusBadge status={o.status} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add components/dashboard/
git commit -m "feat: add dashboard KPI, load chart, and order feed components"
```

---

### Task 9: 대시보드 페이지

**Files:**
- Create: `app/dashboard/page.tsx`

- [ ] **Step 1: `app/dashboard/page.tsx`**

```typescript
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { KpiCard } from "@/components/dashboard/KpiCard"
import { LoadChart } from "@/components/dashboard/LoadChart"
import { OrderFeed } from "@/components/dashboard/OrderFeed"
import { addBusinessDays } from "@/lib/scheduler/businessDays"

export default async function DashboardPage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role === "WORKER_CORE" || role === "WORKER_TANK" || role === "WORKER_ASM") {
    const stageMap: Record<string, string> = {
      WORKER_CORE: "core", WORKER_TANK: "tank", WORKER_ASM: "assembly",
    }
    redirect(`/process/${stageMap[role]}`)
  }

  const now = new Date()
  now.setHours(0, 0, 0, 0)

  const [totalOrders, urgentOrders, delayedOrders, completedOrders, recentOrders, schedules] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { isUrgent: true, status: { not: "COMPLETED" } } }),
      prisma.order.count({ where: { dueDate: { lt: now }, status: { not: "COMPLETED" } } }),
      prisma.order.count({ where: { status: "COMPLETED" } }),
      prisma.order.findMany({
        take: 10,
        include: { model: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.processSchedule.findMany({
        where: {
          status: { not: "COMPLETED" },
          plannedStart: { lte: addBusinessDays(now, 14) },
          plannedEnd: { gte: now },
        },
      }),
    ])

  // 일별 부하 계산 (14 영업일)
  const loadData = Array.from({ length: 14 }, (_, i) => {
    const d = addBusinessDays(now, i)
    const dateStr = `${d.getMonth() + 1}/${d.getDate()}`
    const count = (stage: string) =>
      schedules.filter(
        (s) =>
          s.stage === stage &&
          new Date(s.plannedStart) <= d &&
          new Date(s.plannedEnd) >= d
      ).length
    return { date: dateStr, CORE: count("CORE"), TANK: count("TANK"), ASSEMBLY: count("ASSEMBLY") }
  })

  const serializedOrders = recentOrders.map((o) => ({
    ...o,
    dueDate: o.dueDate.toISOString(),
    createdAt: o.createdAt.toISOString(),
  }))

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-bold text-gray-900">대시보드</h1>

      {/* KPI 4종 */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="전체 주문" value={totalOrders} sub="건" accent="blue" />
        <KpiCard label="긴급 주문" value={urgentOrders} sub="진행 중" accent="orange" />
        <KpiCard label="납기 위험" value={delayedOrders} sub="건" accent="red" />
        <KpiCard label="완료" value={completedOrders} sub="건" accent="green" />
      </div>

      {/* 공정 부하 차트 */}
      <LoadChart data={loadData} />

      {/* 주문 피드 */}
      <OrderFeed orders={serializedOrders} />
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add app/dashboard/
git commit -m "feat: add executive dashboard with KPI cards and load chart"
```

---

## 검증 체크리스트

Plan 2 완료 시 다음을 확인한다:

- [ ] `npm run dev` — 빌드 에러 없음
- [ ] `/login` → admin@demo.com/demo1234 로그인 → `/dashboard` 이동
- [ ] `/dashboard` — KPI 4종, 부하 차트, 주문 피드 렌더링 확인
- [ ] `/schedule` — 간트차트에 공정 바 표시, 좌우 이동 버튼 동작
- [ ] `/schedule/new` — 모델 선택 후 등록 → `/schedule` 리다이렉트
- [ ] `/schedule/[id]` — 날짜 수정 후 저장 → 연쇄 재계산 확인
- [ ] exec@demo.com 로그인 → `/dashboard` 만 접근 가능

---

**다음:** [Plan 3: Field + Data](./2026-06-09-mes-field-data.md) — 현장 공정뷰, 마스터 데이터, 엑셀, KPI 체크
