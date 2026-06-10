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
  bufferDays?: number       // 공정 간 여유일 (0~3, default: 0)
  shiftHoursPerDay?: number // 교대 근무 시간/일 (8/16/24, default: 8)
  earliestStart?: Date      // 전방배정 시 최소 시작일
}

export interface ConflictResult {
  hasConflict: boolean
  conflictingOrderId?: string
  stage?: ProcessStage
}
