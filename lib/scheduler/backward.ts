import { subtractBusinessDays } from "./businessDays"
import type { ScheduleInput, ScheduleSlot } from "./types"

export function scheduleBackward(input: ScheduleInput): ScheduleSlot[] {
  const { modelAssemblyHours, dueDate } = input
  const assemblyDays = Math.ceil(modelAssemblyHours / 8)

  const asmEnd = new Date(dueDate)
  const asmStart = subtractBusinessDays(asmEnd, assemblyDays - 1)

  const tankEnd = subtractBusinessDays(asmStart, 1)
  const tankStart = subtractBusinessDays(tankEnd, 1)

  const coreEnd = subtractBusinessDays(tankStart, 1)
  const coreStart = subtractBusinessDays(coreEnd, 1)

  return [
    { stage: "CORE", plannedStart: coreStart, plannedEnd: coreEnd, status: "PENDING" },
    { stage: "TANK", plannedStart: tankStart, plannedEnd: tankEnd, status: "PENDING" },
    { stage: "ASSEMBLY", plannedStart: asmStart, plannedEnd: asmEnd, status: "PENDING" },
  ]
}
