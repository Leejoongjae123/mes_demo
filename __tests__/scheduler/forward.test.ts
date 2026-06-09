import { describe, it, expect } from "vitest"
import { scheduleForward } from "@/lib/scheduler/forward"

describe("scheduleForward", () => {
  it("should start from given startDate and chain forward", () => {
    const startDate = new Date("2026-06-09T00:00:00.000Z") // 화요일
    const slots = scheduleForward({
      orderId: "o1",
      modelAssemblyHours: 8,
      dueDate: new Date("2026-06-30T00:00:00.000Z"),
      isUrgent: true,
      startDate,
    })

    expect(slots).toHaveLength(3)
    const core = slots.find((s) => s.stage === "CORE")!
    const tank = slots.find((s) => s.stage === "TANK")!
    const asm = slots.find((s) => s.stage === "ASSEMBLY")!

    expect(core.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-09")
    expect(core.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-10")
    expect(tank.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-11")
    expect(tank.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-12")
    expect(asm.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-15")
    expect(asm.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-15")
  })
})
