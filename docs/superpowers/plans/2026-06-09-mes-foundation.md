# MES 생산계획 — Plan 1: Foundation (DB · Auth · Seed · 스케줄러 엔진)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prisma 스키마, Auth.js 인증, 더미 데이터 시드, 스케줄링 엔진(후방/전방/충돌)을 구현한다.

**Architecture:** Next.js 16 App Router 풀스택 모놀리스. Prisma + SQLite(개발). Auth.js v5 Credentials Provider. 스케줄러는 `lib/scheduler/` 순수 TS 모듈로 격리(DB 의존 없음).

**Tech Stack:** Next.js 16.2.7, React 19, TypeScript 5, Prisma 5, next-auth v5, SQLite, date-fns, Vitest

---

## 파일 구조 (이 플랜 범위)

```
prisma/
  schema.prisma
  seed.ts
lib/
  prisma.ts
  auth.ts
  scheduler/
    types.ts
    businessDays.ts
    backward.ts
    forward.ts
    conflict.ts
app/
  api/
    auth/[...nextauth]/route.ts
    seed/route.ts
middleware.ts
vitest.config.ts
__tests__/
  scheduler/
    businessDays.test.ts
    backward.test.ts
    forward.test.ts
    conflict.test.ts
```

---

### Task 1: 의존성 설치 및 Prisma 초기화

**Files:**
- Modify: `package.json`
- Create: `prisma/schema.prisma`

- [ ] **Step 1: 패키지 설치**

```bash
npm install prisma @prisma/client next-auth@beta date-fns xlsx
npm install -D vitest @vitest/ui @types/xlsx
npx prisma init --datasource-provider sqlite
```

Expected: `prisma/schema.prisma` 생성, `.env` 파일에 `DATABASE_URL="file:./dev.db"` 추가됨

- [ ] **Step 2: `prisma/schema.prisma` 작성**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model ProductModel {
  id            String    @id @default(cuid())
  code          String    @unique
  name          String
  category      String
  assemblyHours Float
  orders        Order[]
  bomItems      BomItem[]
}

model Order {
  id        String          @id @default(cuid())
  orderNo   String          @unique
  modelId   String
  model     ProductModel    @relation(fields: [modelId], references: [id])
  quantity  Int
  dueDate   DateTime
  isUrgent  Boolean         @default(false)
  status    String          @default("PENDING")
  schedules ProcessSchedule[]
  createdAt DateTime        @default(now())
}

model ProcessSchedule {
  id           String   @id @default(cuid())
  orderId      String
  order        Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  stage        String
  plannedStart DateTime
  plannedEnd   DateTime
  actualStart  DateTime?
  actualEnd    DateTime?
  status       String   @default("PENDING")
}

model BomItem {
  id       String       @id @default(cuid())
  modelId  String
  model    ProductModel @relation(fields: [modelId], references: [id])
  partCode String
  partName String
  quantity Float
}

model User {
  id       String @id @default(cuid())
  email    String @unique
  password String
  role     String
  name     String
}
```

- [ ] **Step 3: 마이그레이션**

```bash
npx prisma migrate dev --name init
```

Expected: `prisma/migrations/` 디렉토리 생성, `dev.db` 파일 생성됨

- [ ] **Step 4: Commit**

```bash
git add prisma/ .env
git commit -m "feat: add prisma schema with all models"
```

---

### Task 2: Prisma 클라이언트 싱글턴

**Files:**
- Create: `lib/prisma.ts`

- [ ] **Step 1: 싱글턴 작성**

```typescript
// lib/prisma.ts
import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
```

- [ ] **Step 2: Commit**

```bash
git add lib/prisma.ts
git commit -m "feat: add prisma singleton client"
```

---

### Task 3: Auth.js v5 설정 및 미들웨어

**Files:**
- Create: `lib/auth.ts`
- Create: `app/api/auth/[...nextauth]/route.ts`
- Create: `middleware.ts`
- Create: `app/(auth)/login/page.tsx`

- [ ] **Step 1: `.env` 에 AUTH_SECRET 추가**

```bash
openssl rand -base64 32
# 출력값을 .env 에 추가
```

`.env` 에 추가:
```
AUTH_SECRET="<위에서 생성한 값>"
```

- [ ] **Step 2: `lib/auth.ts` 작성**

```typescript
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { prisma } from "@/lib/prisma"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        })
        if (!user || user.password !== credentials.password) return null
        return { id: user.id, email: user.email, name: user.name, role: user.role }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.role = (user as { role: string }).role
      return token
    },
    async session({ session, token }) {
      if (session.user) (session.user as { role?: string }).role = token.role as string
      return session
    },
  },
  pages: { signIn: "/login" },
})
```

- [ ] **Step 3: API Route 핸들러**

```typescript
// app/api/auth/[...nextauth]/route.ts
import { handlers } from "@/lib/auth"
export const { GET, POST } = handlers
```

- [ ] **Step 4: 미들웨어 — 미인증 접근 차단**

```typescript
// middleware.ts
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
  const isLoggedIn = !!req.auth
  const isAuthPage = req.nextUrl.pathname.startsWith("/login")
  const isApiAuth = req.nextUrl.pathname.startsWith("/api/auth")

  if (isApiAuth) return NextResponse.next()
  if (!isLoggedIn && !isAuthPage) {
    return NextResponse.redirect(new URL("/login", req.url))
  }
  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
```

- [ ] **Step 5: 로그인 페이지**

```typescript
// app/(auth)/login/page.tsx
"use client"
import { signIn } from "next-auth/react"
import { useState } from "react"
import { useRouter } from "next/navigation"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    })
    if (result?.error) {
      setError("이메일 또는 비밀번호가 올바르지 않습니다.")
    } else {
      router.push("/dashboard")
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow w-96 space-y-4">
        <h1 className="text-2xl font-bold text-center">MES 생산계획 시스템</h1>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <input
          type="email"
          placeholder="이메일"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border rounded px-3 py-2"
          required
        />
        <input
          type="password"
          placeholder="비밀번호"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border rounded px-3 py-2"
          required
        />
        <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
          로그인
        </button>
      </form>
    </div>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add lib/auth.ts app/api/auth/ middleware.ts app/\(auth\)/
git commit -m "feat: add auth.js v5 credentials auth with role-based middleware"
```

---

### Task 4: 더미 데이터 시드

**Files:**
- Create: `prisma/seed.ts`
- Modify: `package.json` (seed script 추가)

- [ ] **Step 1: `package.json` 에 seed 설정 추가**

```json
"prisma": {
  "seed": "ts-node --esm prisma/seed.ts"
},
"devDependencies": {
  "ts-node": "^10"
}
```

```bash
npm install -D ts-node
```

- [ ] **Step 2: `prisma/seed.ts` 작성**

```typescript
import { PrismaClient } from "@prisma/client"
import { scheduleBackward } from "../lib/scheduler/backward"

const prisma = new PrismaClient()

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

const PARTS_PER_CATEGORY: Record<string, string[]> = {
  HE: ["냉각핀", "튜브번들", "쉘", "배플플레이트", "헤더박스", "노즐", "타이로드", "개스킷", "플랜지", "볼트너트"],
  CH: ["증발기코일", "응축기코일", "팽창밸브", "압축기마운팅", "냉매배관", "필터드라이어", "사이트글라스", "압력게이지", "온도센서", "드레인판"],
  AHU: ["에어필터", "코일하우징", "팬모터", "벨트풀리", "댐퍼", "에어덕트연결구", "점검패널", "절연재", "센서브라켓", "전선관"],
}

function addBusinessDays(date: Date, days: number): Date {
  const result = new Date(date)
  let added = 0
  while (added < days) {
    result.setDate(result.getDate() + 1)
    const dow = result.getDay()
    if (dow !== 0 && dow !== 6) added++
  }
  return result
}

async function main() {
  // 기존 데이터 초기화
  await prisma.processSchedule.deleteMany()
  await prisma.order.deleteMany()
  await prisma.bomItem.deleteMany()
  await prisma.productModel.deleteMany()
  await prisma.user.deleteMany()

  // 사용자 시드
  await prisma.user.createMany({
    data: [
      { email: "admin@demo.com", password: "demo1234", role: "MANAGER", name: "생산관리자" },
      { email: "exec@demo.com", password: "demo1234", role: "EXECUTIVE", name: "경영진" },
      { email: "core@demo.com", password: "demo1234", role: "WORKER_CORE", name: "코어작업자" },
      { email: "tank@demo.com", password: "demo1234", role: "WORKER_TANK", name: "탱크작업자" },
      { email: "asm@demo.com", password: "demo1234", role: "WORKER_ASM", name: "조립작업자" },
    ],
  })

  // 모델 생성
  const createdModels = await Promise.all(
    MODELS.map((m) => prisma.productModel.create({ data: m }))
  )

  // BOM 생성 (모델당 ~30개, 총 600개)
  const bomData = createdModels.flatMap((model) => {
    const parts = PARTS_PER_CATEGORY[model.category] ?? PARTS_PER_CATEGORY["HE"]
    return Array.from({ length: 30 }, (_, i) => ({
      modelId: model.id,
      partCode: `${model.category}-P${String(i + 1).padStart(3, "0")}`,
      partName: parts[i % parts.length] + ` (${model.code})`,
      quantity: Math.round((Math.random() * 9 + 1) * 10) / 10,
    }))
  })
  await prisma.bomItem.createMany({ data: bomData })

  // 주문 50건 생성 (향후 2주 납기일 분포)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const orders = Array.from({ length: 50 }, (_, i) => {
    const model = createdModels[i % createdModels.length]
    const dueDaysFromNow = 5 + Math.floor(Math.random() * 14)
    const dueDate = addBusinessDays(today, dueDaysFromNow)
    const isUrgent = i >= 45 // 마지막 5건 긴급
    return {
      orderNo: `ORD-2026-${String(i + 1).padStart(3, "0")}`,
      modelId: model.id,
      quantity: Math.floor(Math.random() * 5) + 1,
      dueDate,
      isUrgent,
      status: isUrgent ? "URGENT" : "PENDING",
    }
  })

  for (const orderData of orders) {
    const order = await prisma.order.create({ data: orderData })
    const model = createdModels.find((m) => m.id === orderData.modelId)!
    const assemblyDays = Math.ceil(model.assemblyHours / 8)

    // 후방 전개 스케줄 생성
    const asmEnd = new Date(orderData.dueDate)
    const asmStart = subtractBusinessDays(asmEnd, assemblyDays)
    const tankEnd = new Date(asmStart)
    const tankStart = subtractBusinessDays(tankEnd, 2)
    const coreEnd = new Date(tankStart)
    const coreStart = subtractBusinessDays(coreEnd, 2)

    await prisma.processSchedule.createMany({
      data: [
        { orderId: order.id, stage: "CORE", plannedStart: coreStart, plannedEnd: coreEnd, status: "PENDING" },
        { orderId: order.id, stage: "TANK", plannedStart: tankStart, plannedEnd: tankEnd, status: "PENDING" },
        { orderId: order.id, stage: "ASSEMBLY", plannedStart: asmStart, plannedEnd: asmEnd, status: "PENDING" },
      ],
    })
  }

  console.log("✅ Seed complete: 5 users, 20 models, 600 BOM items, 50 orders, 150 schedules")
}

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

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

- [ ] **Step 3: 시드 실행**

```bash
npx prisma db seed
```

Expected: `✅ Seed complete: 5 users, 20 models, 600 BOM items, 50 orders, 150 schedules`

- [ ] **Step 4: 시드 API Route (UI에서 더미데이터 생성 버튼용)**

```typescript
// app/api/seed/route.ts
import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

export async function POST() {
  const session = await auth()
  if (!session || (session.user as { role?: string })?.role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  // 시드 로직 재실행 — execSync 대신 직접 import
  const { runSeed } = await import("@/lib/seed-runner")
  await runSeed()
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 5: Commit**

```bash
git add prisma/seed.ts app/api/seed/
git commit -m "feat: add seed script with 20 models, 600 BOM, 50 orders"
```

---

### Task 5: Vitest 설정

**Files:**
- Create: `vitest.config.ts`

- [ ] **Step 1: `vitest.config.ts` 작성**

```typescript
import { defineConfig } from "vitest/config"
import { resolve } from "path"

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "."),
    },
  },
})
```

- [ ] **Step 2: `package.json` test 스크립트 추가**

```json
"scripts": {
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] **Step 3: Commit**

```bash
git add vitest.config.ts package.json
git commit -m "chore: add vitest config"
```

---

### Task 6: 스케줄러 타입 + 영업일 유틸

**Files:**
- Create: `lib/scheduler/types.ts`
- Create: `lib/scheduler/businessDays.ts`
- Create: `__tests__/scheduler/businessDays.test.ts`

- [ ] **Step 1: 테스트 작성**

```typescript
// __tests__/scheduler/businessDays.test.ts
import { describe, it, expect } from "vitest"
import { addBusinessDays, subtractBusinessDays, countBusinessDays } from "@/lib/scheduler/businessDays"

describe("addBusinessDays", () => {
  it("should skip weekends when adding days", () => {
    // 2026-06-05 금요일 + 1 영업일 = 2026-06-08 월요일
    const friday = new Date("2026-06-05T00:00:00Z")
    const result = addBusinessDays(friday, 1)
    expect(result.toISOString().slice(0, 10)).toBe("2026-06-08")
  })

  it("should add multiple business days crossing weekend", () => {
    // 2026-06-04 목요일 + 3 영업일 = 2026-06-09 화요일
    const thursday = new Date("2026-06-04T00:00:00Z")
    const result = addBusinessDays(thursday, 3)
    expect(result.toISOString().slice(0, 10)).toBe("2026-06-09")
  })

  it("should return same date when adding 0 days", () => {
    const monday = new Date("2026-06-08T00:00:00Z")
    expect(addBusinessDays(monday, 0).toISOString().slice(0, 10)).toBe("2026-06-08")
  })
})

describe("subtractBusinessDays", () => {
  it("should skip weekends when subtracting days", () => {
    // 2026-06-08 월요일 - 1 영업일 = 2026-06-05 금요일
    const monday = new Date("2026-06-08T00:00:00Z")
    const result = subtractBusinessDays(monday, 1)
    expect(result.toISOString().slice(0, 10)).toBe("2026-06-05")
  })
})

describe("countBusinessDays", () => {
  it("should count business days between two dates", () => {
    const start = new Date("2026-06-08T00:00:00Z") // 월
    const end = new Date("2026-06-12T00:00:00Z")   // 금
    expect(countBusinessDays(start, end)).toBe(5)
  })
})
```

- [ ] **Step 2: 테스트 실행 — FAIL 확인**

```bash
npm test -- --reporter=verbose
```

Expected: FAIL (모듈 없음)

- [ ] **Step 3: `lib/scheduler/types.ts` 작성**

```typescript
export type ProcessStage = "CORE" | "TANK" | "ASSEMBLY"
export type OrderStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "DELAYED" | "URGENT"
export type ScheduleStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "DELAYED"

export interface ScheduleSlot {
  stage: ProcessStage
  plannedStart: Date
  plannedEnd: Date
  status: ScheduleStatus
}

export interface ScheduleInput {
  orderId: string
  modelAssemblyHours: number
  dueDate: Date
  isUrgent: boolean
}

export interface ConflictResult {
  hasConflict: boolean
  conflictingOrderId?: string
  stage?: ProcessStage
}
```

- [ ] **Step 4: `lib/scheduler/businessDays.ts` 작성**

```typescript
export function addBusinessDays(date: Date, days: number): Date {
  if (days === 0) return new Date(date)
  const result = new Date(date)
  let added = 0
  const direction = days > 0 ? 1 : -1
  const target = Math.abs(days)
  while (added < target) {
    result.setDate(result.getDate() + direction)
    const dow = result.getDay()
    if (dow !== 0 && dow !== 6) added++
  }
  return result
}

export function subtractBusinessDays(date: Date, days: number): Date {
  return addBusinessDays(date, -days)
}

export function countBusinessDays(start: Date, end: Date): number {
  let count = 0
  const current = new Date(start)
  while (current <= end) {
    const dow = current.getDay()
    if (dow !== 0 && dow !== 6) count++
    current.setDate(current.getDate() + 1)
  }
  return count
}

export function isBusinessDay(date: Date): boolean {
  const dow = date.getDay()
  return dow !== 0 && dow !== 6
}

export function nextBusinessDay(date: Date): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + 1)
  while (!isBusinessDay(result)) {
    result.setDate(result.getDate() + 1)
  }
  return result
}
```

- [ ] **Step 5: 테스트 실행 — PASS 확인**

```bash
npm test -- --reporter=verbose
```

Expected: 5 tests pass

- [ ] **Step 6: Commit**

```bash
git add lib/scheduler/ __tests__/scheduler/businessDays.test.ts
git commit -m "feat: add scheduler types and business day utilities"
```

---

### Task 7: 후방 전개 알고리즘

**Files:**
- Create: `lib/scheduler/backward.ts`
- Create: `__tests__/scheduler/backward.test.ts`

- [ ] **Step 1: 테스트 작성**

```typescript
// __tests__/scheduler/backward.test.ts
import { describe, it, expect } from "vitest"
import { scheduleBackward } from "@/lib/scheduler/backward"

describe("scheduleBackward", () => {
  it("should calculate 3-stage schedule from due date", () => {
    // 납기일 2026-06-19 금요일, assemblyHours=8 → assemblyDays=1
    const dueDate = new Date("2026-06-19T00:00:00Z")
    const slots = scheduleBackward({ orderId: "o1", modelAssemblyHours: 8, dueDate, isUrgent: false })

    expect(slots).toHaveLength(3)
    const asm = slots.find((s) => s.stage === "ASSEMBLY")!
    const tank = slots.find((s) => s.stage === "TANK")!
    const core = slots.find((s) => s.stage === "CORE")!

    // ASSEMBLY: 1일 → 06-19 ~ 06-19
    expect(asm.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-19")
    // TANK: 2일 전, 06-18 ~ 06-17 → 실제 06-17 ~ 06-18
    expect(tank.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-18")
    // CORE: 2일 전
    expect(core.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-16")
  })

  it("should span weekends correctly (16h assembly = 2 business days)", () => {
    // 납기일 2026-06-15 월요일, assemblyHours=16 → 2일
    const dueDate = new Date("2026-06-15T00:00:00Z")
    const slots = scheduleBackward({ orderId: "o2", modelAssemblyHours: 16, dueDate, isUrgent: false })
    const core = slots.find((s) => s.stage === "CORE")!
    // assembly 2일 + tank 2일 + core 2일 = 6 영업일 전
    // 06-15에서 6 영업일 전 = 06-05(금)
    expect(core.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-05")
  })
})
```

- [ ] **Step 2: 테스트 실행 — FAIL 확인**

```bash
npm test -- --reporter=verbose
```

Expected: FAIL (scheduleBackward not defined)

- [ ] **Step 3: `lib/scheduler/backward.ts` 작성**

```typescript
import { subtractBusinessDays } from "./businessDays"
import type { ScheduleInput, ScheduleSlot } from "./types"

export function scheduleBackward(input: ScheduleInput): ScheduleSlot[] {
  const { orderId: _, modelAssemblyHours, dueDate } = input
  const assemblyDays = Math.ceil(modelAssemblyHours / 8)

  const asmEnd = new Date(dueDate)
  const asmStart = subtractBusinessDays(asmEnd, assemblyDays - 1)

  const tankEnd = subtractBusinessDays(asmStart, 1)
  const tankStart = subtractBusinessDays(tankEnd, 1) // 2일 = start~end 포함

  const coreEnd = subtractBusinessDays(tankStart, 1)
  const coreStart = subtractBusinessDays(coreEnd, 1)

  return [
    { stage: "CORE", plannedStart: coreStart, plannedEnd: coreEnd, status: "PENDING" },
    { stage: "TANK", plannedStart: tankStart, plannedEnd: tankEnd, status: "PENDING" },
    { stage: "ASSEMBLY", plannedStart: asmStart, plannedEnd: asmEnd, status: "PENDING" },
  ]
}
```

- [ ] **Step 4: 테스트 실행 — PASS 확인**

```bash
npm test -- --reporter=verbose
```

Expected: backward tests pass

- [ ] **Step 5: Commit**

```bash
git add lib/scheduler/backward.ts __tests__/scheduler/backward.test.ts
git commit -m "feat: implement backward scheduling algorithm with tests"
```

---

### Task 8: 전방 전개 알고리즘 (긴급 주문)

**Files:**
- Create: `lib/scheduler/forward.ts`
- Create: `__tests__/scheduler/forward.test.ts`

- [ ] **Step 1: 테스트 작성**

```typescript
// __tests__/scheduler/forward.test.ts
import { describe, it, expect } from "vitest"
import { scheduleForward } from "@/lib/scheduler/forward"

describe("scheduleForward", () => {
  it("should start from given startDate and chain forward", () => {
    const startDate = new Date("2026-06-09T00:00:00Z") // 화요일
    const slots = scheduleForward({
      orderId: "o1",
      modelAssemblyHours: 8,
      dueDate: new Date("2026-06-30T00:00:00Z"),
      isUrgent: true,
      startDate,
    })

    expect(slots).toHaveLength(3)
    const core = slots.find((s) => s.stage === "CORE")!
    const tank = slots.find((s) => s.stage === "TANK")!
    const asm = slots.find((s) => s.stage === "ASSEMBLY")!

    expect(core.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-09")
    expect(core.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-10")
    expect(tank.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-11")
    expect(tank.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-12")
    expect(asm.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-15") // 월요일 (주말 건너뜀)
    expect(asm.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-15")
  })
})
```

- [ ] **Step 2: 테스트 실행 — FAIL 확인**

```bash
npm test -- --reporter=verbose
```

- [ ] **Step 3: `lib/scheduler/forward.ts` 작성**

```typescript
import { addBusinessDays, nextBusinessDay } from "./businessDays"
import type { ScheduleInput, ScheduleSlot } from "./types"

interface ForwardInput extends ScheduleInput {
  startDate?: Date
}

export function scheduleForward(input: ForwardInput): ScheduleSlot[] {
  const { modelAssemblyHours, startDate } = input
  const assemblyDays = Math.ceil(modelAssemblyHours / 8)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const coreStart = startDate ?? today

  const coreEnd = addBusinessDays(coreStart, 1)       // 2 영업일 (start+end)
  const tankStart = addBusinessDays(coreEnd, 1)
  const tankEnd = addBusinessDays(tankStart, 1)
  const asmStart = addBusinessDays(tankEnd, 1)
  const asmEnd = addBusinessDays(asmStart, assemblyDays - 1)

  return [
    { stage: "CORE", plannedStart: coreStart, plannedEnd: coreEnd, status: "PENDING" },
    { stage: "TANK", plannedStart: tankStart, plannedEnd: tankEnd, status: "PENDING" },
    { stage: "ASSEMBLY", plannedStart: asmStart, plannedEnd: asmEnd, status: "PENDING" },
  ]
}
```

- [ ] **Step 4: 테스트 실행 — PASS 확인**

```bash
npm test -- --reporter=verbose
```

- [ ] **Step 5: Commit**

```bash
git add lib/scheduler/forward.ts __tests__/scheduler/forward.test.ts
git commit -m "feat: implement forward scheduling for urgent orders with tests"
```

---

### Task 9: 충돌 감지

**Files:**
- Create: `lib/scheduler/conflict.ts`
- Create: `__tests__/scheduler/conflict.test.ts`

> 충돌 감지는 DB 조회 기반이므로 Prisma를 직접 사용한다. 테스트는 Prisma mock 없이 순수 날짜 겹침 로직만 단위 테스트한다.

- [ ] **Step 1: 날짜 겹침 유틸 테스트**

```typescript
// __tests__/scheduler/conflict.test.ts
import { describe, it, expect } from "vitest"
import { isOverlapping } from "@/lib/scheduler/conflict"

describe("isOverlapping", () => {
  it("should detect overlapping ranges", () => {
    const a = { start: new Date("2026-06-09"), end: new Date("2026-06-11") }
    const b = { start: new Date("2026-06-10"), end: new Date("2026-06-13") }
    expect(isOverlapping(a.start, a.end, b.start, b.end)).toBe(true)
  })

  it("should detect non-overlapping ranges", () => {
    const a = { start: new Date("2026-06-09"), end: new Date("2026-06-10") }
    const b = { start: new Date("2026-06-11"), end: new Date("2026-06-12") }
    expect(isOverlapping(a.start, a.end, b.start, b.end)).toBe(false)
  })

  it("should detect adjacent ranges as non-overlapping", () => {
    // end = next start 는 충돌 아님 (공정 연속 배치)
    const a = { start: new Date("2026-06-09"), end: new Date("2026-06-10") }
    const b = { start: new Date("2026-06-10"), end: new Date("2026-06-11") }
    expect(isOverlapping(a.start, a.end, b.start, b.end)).toBe(false)
  })
})
```

- [ ] **Step 2: 테스트 실행 — FAIL 확인**

```bash
npm test -- --reporter=verbose
```

- [ ] **Step 3: `lib/scheduler/conflict.ts` 작성**

```typescript
import { prisma } from "@/lib/prisma"
import type { ProcessStage, ScheduleSlot } from "./types"

export function isOverlapping(startA: Date, endA: Date, startB: Date, endB: Date): boolean {
  return startA < endB && startB < endA
}

export async function findConflicts(
  slots: ScheduleSlot[],
  excludeOrderId?: string
): Promise<{ stage: ProcessStage; conflictingOrderId: string }[]> {
  const conflicts: { stage: ProcessStage; conflictingOrderId: string }[] = []

  for (const slot of slots) {
    const existing = await prisma.processSchedule.findFirst({
      where: {
        stage: slot.stage,
        status: { not: "COMPLETED" },
        ...(excludeOrderId ? { order: { id: { not: excludeOrderId } } } : {}),
        plannedStart: { lt: slot.plannedEnd },
        plannedEnd: { gt: slot.plannedStart },
      },
      include: { order: true },
    })

    if (existing) {
      conflicts.push({
        stage: slot.stage as ProcessStage,
        conflictingOrderId: existing.orderId,
      })
    }
  }

  return conflicts
}
```

- [ ] **Step 4: 테스트 실행 — PASS 확인**

```bash
npm test -- --reporter=verbose
```

Expected: 3 conflict tests pass

- [ ] **Step 5: Commit**

```bash
git add lib/scheduler/conflict.ts __tests__/scheduler/conflict.test.ts
git commit -m "feat: implement conflict detection with overlap logic and tests"
```

---

### Task 10: 주문 API Routes

**Files:**
- Create: `app/api/orders/route.ts`
- Create: `app/api/orders/[id]/route.ts`

- [ ] **Step 1: `app/api/orders/route.ts` 작성**

```typescript
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { scheduleBackward } from "@/lib/scheduler/backward"
import { scheduleForward } from "@/lib/scheduler/forward"
import { findConflicts } from "@/lib/scheduler/conflict"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orders = await prisma.order.findMany({
    include: { model: true, schedules: true },
    orderBy: { dueDate: "asc" },
  })
  return NextResponse.json(orders)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json()
  const { modelId, quantity, dueDate, isUrgent } = body

  const model = await prisma.productModel.findUnique({ where: { id: modelId } })
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 })

  const count = await prisma.order.count()
  const orderNo = `ORD-${new Date().getFullYear()}-${String(count + 1).padStart(3, "0")}`

  const input = {
    orderId: "",
    modelAssemblyHours: model.assemblyHours,
    dueDate: new Date(dueDate),
    isUrgent: Boolean(isUrgent),
  }

  const slots = isUrgent ? scheduleForward(input) : scheduleBackward(input)
  const conflicts = await findConflicts(slots)

  // preview 모드: conflicts 있으면 반환만
  if (conflicts.length > 0) {
    return NextResponse.json({ conflicts, slots, preview: true }, { status: 200 })
  }

  const order = await prisma.order.create({
    data: {
      orderNo,
      modelId,
      quantity: Number(quantity),
      dueDate: new Date(dueDate),
      isUrgent: Boolean(isUrgent),
      status: isUrgent ? "URGENT" : "PENDING",
      schedules: {
        create: slots.map((s) => ({
          stage: s.stage,
          plannedStart: s.plannedStart,
          plannedEnd: s.plannedEnd,
          status: "PENDING",
        })),
      },
    },
    include: { model: true, schedules: true },
  })

  return NextResponse.json(order, { status: 201 })
}
```

- [ ] **Step 2: `app/api/orders/[id]/route.ts` 작성**

```typescript
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params
  const order = await prisma.order.findUnique({
    where: { id },
    include: { model: true, schedules: { orderBy: { plannedStart: "asc" } } },
  })
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(order)
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  const body = await req.json()
  const order = await prisma.order.update({
    where: { id },
    data: { status: body.status, dueDate: body.dueDate ? new Date(body.dueDate) : undefined },
    include: { model: true, schedules: true },
  })
  return NextResponse.json(order)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  await prisma.order.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 3: Commit**

```bash
git add app/api/orders/
git commit -m "feat: add order CRUD API with auto-scheduling on create"
```

---

### Task 11: 스케줄 수동 조정 API

**Files:**
- Create: `app/api/schedules/route.ts`
- Create: `app/api/schedules/[id]/route.ts`

- [ ] **Step 1: `app/api/schedules/route.ts`**

```typescript
import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const schedules = await prisma.processSchedule.findMany({
    include: { order: { include: { model: true } } },
    orderBy: { plannedStart: "asc" },
  })
  return NextResponse.json(schedules)
}
```

- [ ] **Step 2: `app/api/schedules/[id]/route.ts` — 수동 조정 + 연쇄 재계산**

```typescript
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { addBusinessDays } from "@/lib/scheduler/businessDays"
import { findConflicts } from "@/lib/scheduler/conflict"
import type { ProcessStage, ScheduleSlot } from "@/lib/scheduler/types"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const body = await req.json()
  // body: { plannedStart: ISO string } — 시작일 수동 변경

  const schedule = await prisma.processSchedule.findUnique({
    where: { id },
    include: { order: { include: { model: true, schedules: true } } },
  })
  if (!schedule) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const newStart = new Date(body.plannedStart)
  const model = schedule.order.model
  const assemblyDays = Math.ceil(model.assemblyHours / 8)

  const stageDays: Record<ProcessStage, number> = {
    CORE: 2, TANK: 2, ASSEMBLY: assemblyDays,
  }
  const days = stageDays[schedule.stage as ProcessStage]
  const newEnd = addBusinessDays(newStart, days - 1)

  // 연쇄 재계산
  const stageOrder: ProcessStage[] = ["CORE", "TANK", "ASSEMBLY"]
  const currentIdx = stageOrder.indexOf(schedule.stage as ProcessStage)
  const updatedSlots: ScheduleSlot[] = []

  let cursor = newEnd
  for (let i = currentIdx; i < stageOrder.length; i++) {
    const stage = stageOrder[i]
    const d = stageDays[stage]
    const start = i === currentIdx ? newStart : addBusinessDays(cursor, 1)
    const end = addBusinessDays(start, d - 1)
    updatedSlots.push({ stage, plannedStart: start, plannedEnd: end, status: "PENDING" })
    cursor = end
  }

  const conflicts = await findConflicts(updatedSlots, schedule.orderId)
  if (conflicts.length > 0) {
    return NextResponse.json({ conflicts, warning: true }, { status: 200 })
  }

  // 업데이트
  for (const slot of updatedSlots) {
    await prisma.processSchedule.updateMany({
      where: { orderId: schedule.orderId, stage: slot.stage },
      data: { plannedStart: slot.plannedStart, plannedEnd: slot.plannedEnd },
    })
  }

  const updated = await prisma.processSchedule.findMany({
    where: { orderId: schedule.orderId },
  })
  return NextResponse.json(updated)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // 작업 완료 상태 업데이트 (현장작업자용)
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const { status, actualStart, actualEnd } = await req.json()

  const updated = await prisma.processSchedule.update({
    where: { id },
    data: {
      status,
      actualStart: actualStart ? new Date(actualStart) : undefined,
      actualEnd: actualEnd ? new Date(actualEnd) : undefined,
    },
  })
  return NextResponse.json(updated)
}
```

- [ ] **Step 3: Commit**

```bash
git add app/api/schedules/
git commit -m "feat: add schedule API with manual adjustment and cascade recalculation"
```

---

## 검증 체크리스트

플랜 1 완료 시 다음을 확인한다:

- [ ] `npx prisma studio` 실행 → 5개 테이블 확인
- [ ] `npm test` → scheduler 테스트 전체 PASS
- [ ] `npm run dev` → `/login` 접근 시 로그인 페이지 표시
- [ ] `admin@demo.com / demo1234` 로그인 → `/dashboard` 리다이렉트
- [ ] `POST /api/seed` → 50건 주문 생성 확인
- [ ] `GET /api/orders` → JSON 반환 확인

---

**다음:** [Plan 2: UI Core](./2026-06-09-mes-ui-core.md) — 간트차트, 스케줄 페이지, 신규주문 등록, 대시보드
