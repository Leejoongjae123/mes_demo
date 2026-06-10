import { processSchedules } from "@/lib/dummy-data"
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
    const existing = processSchedules.find(
      (s) =>
        s.stage === slot.stage &&
        s.status !== "COMPLETED" &&
        (excludeOrderId ? s.orderId !== excludeOrderId : true) &&
        s.plannedStart < slot.plannedEnd &&
        s.plannedEnd > slot.plannedStart
    )

    if (existing) {
      conflicts.push({
        stage: slot.stage as ProcessStage,
        conflictingOrderId: existing.orderId,
      })
    }
  }

  return conflicts
}
