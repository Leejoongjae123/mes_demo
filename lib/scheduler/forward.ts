import { addBusinessDays } from "./businessDays"
import type { ScheduleInput, ScheduleSlot } from "./types"

interface ForwardInput extends ScheduleInput {
  startDate?: Date
}

export function scheduleForward(input: ForwardInput): ScheduleSlot[] {
  const { modelAssemblyHours, startDate, bufferDays = 0, shiftHoursPerDay = 8 } = input
  const assemblyDays = Math.max(1, Math.ceil(modelAssemblyHours / shiftHoursPerDay))
  const stageDays = Math.max(1, Math.ceil(16 / shiftHoursPerDay))
  const buf = bufferDays

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const coreStart = startDate ? new Date(startDate) : today

  const coreEnd = addBusinessDays(coreStart, stageDays - 1)
  const tankStart = addBusinessDays(coreEnd, 1 + buf)
  const tankEnd = addBusinessDays(tankStart, stageDays - 1)
  const asmStart = addBusinessDays(tankEnd, 1 + buf)
  const asmEnd = addBusinessDays(asmStart, assemblyDays - 1)

  return [
    { stage: "CORE", plannedStart: coreStart, plannedEnd: coreEnd, status: "PENDING" },
    { stage: "TANK", plannedStart: tankStart, plannedEnd: tankEnd, status: "PENDING" },
    { stage: "ASSEMBLY", plannedStart: asmStart, plannedEnd: asmEnd, status: "PENDING" },
  ]
}
