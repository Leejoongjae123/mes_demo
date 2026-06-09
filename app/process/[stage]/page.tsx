import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { TodayTaskList } from "@/components/process/TodayTaskList"

const STAGE_MAP: Record<string, string> = { core: "CORE", tank: "TANK", assembly: "ASSEMBLY" }
const STAGE_LABELS: Record<string, string> = { core: "코어", tank: "탱크", assembly: "조립" }
const ROLE_STAGE_MAP: Record<string, string> = {
  WORKER_CORE: "core", WORKER_TANK: "tank", WORKER_ASM: "assembly",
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

  const role = (session.user as { role?: string })?.role ?? ""
  if (role.startsWith("WORKER_") && ROLE_STAGE_MAP[role] !== stage) {
    redirect(`/process/${ROLE_STAGE_MAP[role]}`)
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const schedules = await prisma.processSchedule.findMany({
    where: {
      stage: dbStage,
      status: { in: ["PENDING", "IN_PROGRESS"] },
      plannedStart: { lte: tomorrow },
      plannedEnd: { gte: today },
    },
    include: { order: { include: { model: true } } },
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
          {today.toLocaleDateString("ko-KR", {
            year: "numeric", month: "long", day: "numeric", weekday: "long",
          })}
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
