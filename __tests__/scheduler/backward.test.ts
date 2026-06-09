import { describe, it, expect } from "vitest"
import { scheduleBackward } from "@/lib/scheduler/backward"

describe("scheduleBackward", () => {
  it("should calculate 3-stage schedule from due date (8h assembly = 1 day)", () => {
    const dueDate = new Date("2026-06-19T00:00:00.000Z") // 금요일
    const slots = scheduleBackward({ orderId: "o1", modelAssemblyHours: 8, dueDate, isUrgent: false })

    expect(slots).toHaveLength(3)
    const asm = slots.find((s) => s.stage === "ASSEMBLY")!
    const tank = slots.find((s) => s.stage === "TANK")!
    const core = slots.find((s) => s.stage === "CORE")!

    expect(asm.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-19")
    expect(asm.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-19")
    expect(tank.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-18")
    expect(tank.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-17")
    expect(core.plannedEnd.toISOString().slice(0, 10)).toBe("2026-06-16")
    expect(core.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-15")
  })

  it("should span weekends correctly", () => {
    const dueDate = new Date("2026-06-15T00:00:00.000Z") // 월요일
    const slots = scheduleBackward({ orderId: "o2", modelAssemblyHours: 16, dueDate, isUrgent: false })
    const core = slots.find((s) => s.stage === "CORE")!
    // 조립 2일 + 탱크 2일 + 코어 2일 = 6 영업일 전
    expect(core.plannedStart.toISOString().slice(0, 10)).toBe("2026-06-08")
  })
})
