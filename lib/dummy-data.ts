// ─── Types ───────────────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  password: string
  role: string
  name: string
}

export interface ProductModel {
  id: string
  code: string
  name: string
  category: string
  assemblyHours: number
}

export interface BomItem {
  id: string
  modelId: string
  partCode: string
  partName: string
  quantity: number
}

export interface Order {
  id: string
  orderNo: string
  modelId: string
  quantity: number
  dueDate: Date
  isUrgent: boolean
  status: string
  createdAt: Date
}

export interface ProcessSchedule {
  id: string
  orderId: string
  stage: string
  plannedStart: Date
  plannedEnd: Date
  actualStart: Date | null
  actualEnd: Date | null
  status: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

let _counter = 0
function cuid(): string {
  _counter++
  return `clm${Date.now().toString(36)}${_counter.toString(36).padStart(6, "0")}`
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

function subtractBizDays(date: Date, days: number): Date {
  const result = new Date(date)
  let subtracted = 0
  while (subtracted < days) {
    result.setDate(result.getDate() - 1)
    const dow = result.getDay()
    if (dow !== 0 && dow !== 6) subtracted++
  }
  return result
}

// ─── Base date: 2026-06-10 ──────────────────────────────────────────────────

const TODAY = new Date(2026, 5, 10) // June 10, 2026
TODAY.setHours(0, 0, 0, 0)

// ─── Users ───────────────────────────────────────────────────────────────────

export let users: User[] = [
  { id: cuid(), email: "hong@demo.com", password: "1234", role: "MANAGER", name: "홍길동" },
  { id: cuid(), email: "kim@demo.com", password: "1234", role: "EXECUTIVE", name: "김사장" },
  { id: cuid(), email: "lee@demo.com", password: "1234", role: "WORKER_CORE", name: "이코어" },
  { id: cuid(), email: "park@demo.com", password: "1234", role: "WORKER_TANK", name: "박탱크" },
  { id: cuid(), email: "choi@demo.com", password: "1234", role: "WORKER_ASM", name: "최조립" },
]

// ─── Product Models (10) ─────────────────────────────────────────────────────

export let productModels: ProductModel[] = [
  { id: cuid(), code: "HE-200", name: "열교환기 HE-200", category: "HE", assemblyHours: 4 },
  { id: cuid(), code: "HE-300", name: "열교환기 HE-300", category: "HE", assemblyHours: 6 },
  { id: cuid(), code: "HE-500", name: "열교환기 HE-500", category: "HE", assemblyHours: 10 },
  { id: cuid(), code: "HE-700", name: "열교환기 HE-700", category: "HE", assemblyHours: 14 },
  { id: cuid(), code: "CH-300", name: "냉각기 CH-300", category: "CH", assemblyHours: 6 },
  { id: cuid(), code: "CH-500", name: "냉각기 CH-500", category: "CH", assemblyHours: 10 },
  { id: cuid(), code: "CH-400", name: "냉각기 CH-400", category: "CH", assemblyHours: 8 },
  { id: cuid(), code: "AHU-200", name: "공조기 AHU-200", category: "AHU", assemblyHours: 4 },
  { id: cuid(), code: "AHU-300", name: "공조기 AHU-300", category: "AHU", assemblyHours: 6 },
  { id: cuid(), code: "AHU-400", name: "공조기 AHU-400", category: "AHU", assemblyHours: 8 },
]

// ─── BOM Items (5~6 per model) ───────────────────────────────────────────────

const PARTS_BY_CAT: Record<string, { code: string; name: string }[]> = {
  HE: [
    { code: "HE-FIN-01", name: "냉각핀" },
    { code: "HE-TUB-01", name: "튜브번들" },
    { code: "HE-SHL-01", name: "쉘" },
    { code: "HE-BAF-01", name: "배플플레이트" },
    { code: "HE-HDR-01", name: "헤더박스" },
    { code: "HE-NZL-01", name: "노즐" },
  ],
  CH: [
    { code: "CH-EVP-01", name: "증발기코일" },
    { code: "CH-CND-01", name: "응축기코일" },
    { code: "CH-EXV-01", name: "팽창밸브" },
    { code: "CH-CMP-01", name: "압축기마운팅" },
    { code: "CH-PIP-01", name: "냉매배관" },
  ],
  AHU: [
    { code: "AHU-FLT-01", name: "에어필터" },
    { code: "AHU-COL-01", name: "코일하우징" },
    { code: "AHU-FAN-01", name: "팬모터" },
    { code: "AHU-BLT-01", name: "벨트풀리" },
    { code: "AHU-DMP-01", name: "댐퍼" },
    { code: "AHU-DCT-01", name: "에어덕트연결구" },
  ],
}

function generateBomItems(): BomItem[] {
  const items: BomItem[] = []
  for (const model of productModels) {
    const parts = PARTS_BY_CAT[model.category] ?? PARTS_BY_CAT["HE"]
    for (const part of parts) {
      items.push({
        id: cuid(),
        modelId: model.id,
        partCode: `${part.code}-${model.code}`,
        partName: `${part.name} (${model.code})`,
        quantity: Math.round((Math.random() * 9 + 1) * 10) / 10,
      })
    }
  }
  return items
}

export let bomItems: BomItem[] = generateBomItems()

// ─── Orders (20) ─────────────────────────────────────────────────────────────

interface OrderSeed {
  dayOffset: number
  modelIdx: number
  qty: number
  status: string
  isUrgent: boolean
  createdDaysAgo: number
}

const ORDER_SEEDS: OrderSeed[] = [
  { dayOffset: -10, modelIdx: 0, qty: 3, status: "COMPLETED", isUrgent: false, createdDaysAgo: 14 },
  { dayOffset: -7, modelIdx: 1, qty: 2, status: "COMPLETED", isUrgent: false, createdDaysAgo: 13 },
  { dayOffset: -5, modelIdx: 4, qty: 1, status: "COMPLETED", isUrgent: false, createdDaysAgo: 12 },
  { dayOffset: -3, modelIdx: 7, qty: 4, status: "COMPLETED", isUrgent: false, createdDaysAgo: 11 },
  { dayOffset: -1, modelIdx: 2, qty: 2, status: "IN_PROGRESS", isUrgent: false, createdDaysAgo: 10 },
  { dayOffset: 0, modelIdx: 3, qty: 1, status: "IN_PROGRESS", isUrgent: false, createdDaysAgo: 9 },
  { dayOffset: 1, modelIdx: 5, qty: 3, status: "IN_PROGRESS", isUrgent: true, createdDaysAgo: 8 },
  { dayOffset: 2, modelIdx: 8, qty: 2, status: "PENDING", isUrgent: false, createdDaysAgo: 7 },
  { dayOffset: 3, modelIdx: 6, qty: 5, status: "PENDING", isUrgent: false, createdDaysAgo: 7 },
  { dayOffset: 5, modelIdx: 9, qty: 1, status: "PENDING", isUrgent: false, createdDaysAgo: 6 },
  { dayOffset: 7, modelIdx: 0, qty: 2, status: "PENDING", isUrgent: false, createdDaysAgo: 5 },
  { dayOffset: 8, modelIdx: 1, qty: 3, status: "URGENT", isUrgent: true, createdDaysAgo: 4 },
  { dayOffset: 10, modelIdx: 4, qty: 1, status: "PENDING", isUrgent: false, createdDaysAgo: 4 },
  { dayOffset: 12, modelIdx: 2, qty: 4, status: "PENDING", isUrgent: false, createdDaysAgo: 3 },
  { dayOffset: 14, modelIdx: 7, qty: 2, status: "URGENT", isUrgent: true, createdDaysAgo: 3 },
  { dayOffset: 18, modelIdx: 5, qty: 3, status: "PENDING", isUrgent: false, createdDaysAgo: 2 },
  { dayOffset: 20, modelIdx: 3, qty: 1, status: "PENDING", isUrgent: false, createdDaysAgo: 2 },
  { dayOffset: 22, modelIdx: 6, qty: 2, status: "PENDING", isUrgent: false, createdDaysAgo: 1 },
  { dayOffset: 25, modelIdx: 8, qty: 5, status: "URGENT", isUrgent: true, createdDaysAgo: 1 },
  { dayOffset: 30, modelIdx: 9, qty: 1, status: "PENDING", isUrgent: false, createdDaysAgo: 0 },
]

function generateOrders(): Order[] {
  return ORDER_SEEDS.map((seed, i) => {
    const dueDate = new Date(TODAY)
    dueDate.setDate(dueDate.getDate() + seed.dayOffset)
    const createdAt = new Date(TODAY)
    createdAt.setDate(createdAt.getDate() - seed.createdDaysAgo)
    return {
      id: cuid(),
      orderNo: `ORD-2026-${String(i + 1).padStart(3, "0")}`,
      modelId: productModels[seed.modelIdx].id,
      quantity: seed.qty,
      dueDate,
      isUrgent: seed.isUrgent,
      status: seed.isUrgent && seed.status === "PENDING" ? "URGENT" : seed.status,
      createdAt,
    }
  })
}

export let orders: Order[] = generateOrders()

// ─── Process Schedules (3 per order: CORE → TANK → ASSEMBLY) ────────────────

function generateSchedules(): ProcessSchedule[] {
  const schedules: ProcessSchedule[] = []
  for (const order of orders) {
    const model = productModels.find((m) => m.id === order.modelId)!
    const asmDays = Math.ceil(model.assemblyHours / 8)

    const asmEnd = new Date(order.dueDate)
    const asmStart = subtractBizDays(asmEnd, asmDays - 1)
    const tankEnd = subtractBizDays(asmStart, 1)
    const tankStart = subtractBizDays(tankEnd, 1)
    const coreEnd = subtractBizDays(tankStart, 1)
    const coreStart = subtractBizDays(coreEnd, 1)

    let coreStatus = "PENDING"
    let tankStatus = "PENDING"
    let asmStatus = "PENDING"

    if (order.status === "COMPLETED") {
      coreStatus = "COMPLETED"
      tankStatus = "COMPLETED"
      asmStatus = "COMPLETED"
    } else if (order.status === "IN_PROGRESS") {
      coreStatus = "COMPLETED"
      tankStatus = "IN_PROGRESS"
    }

    schedules.push(
      {
        id: cuid(),
        orderId: order.id,
        stage: "CORE",
        plannedStart: coreStart,
        plannedEnd: coreEnd,
        actualStart: coreStatus !== "PENDING" ? coreStart : null,
        actualEnd: coreStatus === "COMPLETED" ? coreEnd : null,
        status: coreStatus,
      },
      {
        id: cuid(),
        orderId: order.id,
        stage: "TANK",
        plannedStart: tankStart,
        plannedEnd: tankEnd,
        actualStart: tankStatus === "IN_PROGRESS" ? tankStart : tankStatus === "COMPLETED" ? tankStart : null,
        actualEnd: tankStatus === "COMPLETED" ? tankEnd : null,
        status: tankStatus,
      },
      {
        id: cuid(),
        orderId: order.id,
        stage: "ASSEMBLY",
        plannedStart: asmStart,
        plannedEnd: asmEnd,
        actualStart: asmStatus === "COMPLETED" ? asmStart : null,
        actualEnd: asmStatus === "COMPLETED" ? asmEnd : null,
        status: asmStatus,
      },
    )
  }
  return schedules
}

export let processSchedules: ProcessSchedule[] = generateSchedules()

// ─── Re-export cuid for use in API routes ────────────────────────────────────

export { cuid as generateId }
