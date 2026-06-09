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
