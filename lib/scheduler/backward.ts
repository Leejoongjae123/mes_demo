import { subtractBusinessDays } from "./businessDays"
import type { ScheduleInput, ScheduleSlot } from "./types"

export function scheduleBackward(input: ScheduleInput): ScheduleSlot[] {
  const { modelAssemblyHours, dueDate, bufferDays = 0, shiftHoursPerDay = 8 } = input
  const assemblyDays = Math.max(1, Math.ceil(modelAssemblyHours / shiftHoursPerDay))
  const stageDays = Math.max(1, Math.ceil(16 / shiftHoursPerDay))
  const buf = bufferDays

  const asmEnd = new Date(dueDate)
  const asmStart = subtractBusinessDays(asmEnd, assemblyDays - 1)

  const tankEnd = subtractBusinessDays(asmStart, 1 + buf)
  const tankStart = subtractBusinessDays(tankEnd, stageDays - 1)

  const coreEnd = subtractBusinessDays(tankStart, 1 + buf)
  const coreStart = subtractBusinessDays(coreEnd, stageDays - 1)

  return [
    { stage: "CORE", plannedStart: coreStart, plannedEnd: coreEnd, status: "PENDING" },
    { stage: "TANK", plannedStart: tankStart, plannedEnd: tankEnd, status: "PENDING" },
    { stage: "ASSEMBLY", plannedStart: asmStart, plannedEnd: asmEnd, status: "PENDING" },
  ]
}
