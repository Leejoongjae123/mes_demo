import { PrismaClient } from "../app/generated/prisma/client"
import { PrismaLibSql } from "@prisma/adapter-libsql"

const url = process.env.DATABASE_URL ?? "file:./dev.db"
const adapter = new PrismaLibSql({ url: url.startsWith("file:") ? url : `file:${url}` })
const prisma = new PrismaClient({ adapter })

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

async function main() {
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

  const createdModels = await Promise.all(
    MODELS.map((m) => prisma.productModel.create({ data: m }))
  )

  // BOM (모델당 30개)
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
    const asmStart = subtractBizDays(asmEnd, asmDays - 1)
    const tankEnd = subtractBizDays(asmStart, 1)
    const tankStart = subtractBizDays(tankEnd, 1)
    const coreEnd = subtractBizDays(tankStart, 1)
    const coreStart = subtractBizDays(coreEnd, 1)

    await prisma.processSchedule.createMany({
      data: [
        { orderId: order.id, stage: "CORE", plannedStart: coreStart, plannedEnd: coreEnd, status: "PENDING" },
        { orderId: order.id, stage: "TANK", plannedStart: tankStart, plannedEnd: tankEnd, status: "PENDING" },
        { orderId: order.id, stage: "ASSEMBLY", plannedStart: asmStart, plannedEnd: asmEnd, status: "PENDING" },
      ],
    })
  }

  console.log("Seed complete: 5 users, 20 models, 600 BOM, 50 orders, 150 schedules")
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
