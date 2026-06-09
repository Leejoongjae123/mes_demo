import { addBusinessDays } from "./businessDays"
import type { ScheduleInput, ScheduleSlot } from "./types"

interface ForwardInput extends ScheduleInput {
  startDate?: Date
}

export function scheduleForward(input: ForwardInput): ScheduleSlot[] {
  const { modelAssemblyHours, startDate } = input
  const assemblyDays = Math.ceil(modelAssemblyHours / 8)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const coreStart = startDate ? new Date(startDate) : today

  const coreEnd = addBusinessDays(coreStart, 1)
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
