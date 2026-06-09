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
