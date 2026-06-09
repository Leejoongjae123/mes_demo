import { describe, it, expect } from "vitest"
import { addBusinessDays, subtractBusinessDays, countBusinessDays } from "@/lib/scheduler/businessDays"

describe("addBusinessDays", () => {
  it("should skip weekends when adding days", () => {
    // 2026-06-05 금요일 + 1 영업일 = 2026-06-08 월요일
    const friday = new Date("2026-06-05T00:00:00.000Z")
    const result = addBusinessDays(friday, 1)
    expect(result.toISOString().slice(0, 10)).toBe("2026-06-08")
  })

  it("should add multiple business days crossing weekend", () => {
    // 2026-06-04 목요일 + 3 영업일 = 2026-06-09 화요일
    const thursday = new Date("2026-06-04T00:00:00.000Z")
    const result = addBusinessDays(thursday, 3)
    expect(result.toISOString().slice(0, 10)).toBe("2026-06-09")
  })

  it("should return same date when adding 0 days", () => {
    const monday = new Date("2026-06-08T00:00:00.000Z")
    expect(addBusinessDays(monday, 0).toISOString().slice(0, 10)).toBe("2026-06-08")
  })
})

describe("subtractBusinessDays", () => {
  it("should skip weekends when subtracting days", () => {
    // 2026-06-08 월요일 - 1 영업일 = 2026-06-05 금요일
    const monday = new Date("2026-06-08T00:00:00.000Z")
    const result = subtractBusinessDays(monday, 1)
    expect(result.toISOString().slice(0, 10)).toBe("2026-06-05")
  })
})

describe("countBusinessDays", () => {
  it("should count business days between two dates", () => {
    const start = new Date("2026-06-08T00:00:00.000Z") // 월
    const end = new Date("2026-06-12T00:00:00.000Z")   // 금
    expect(countBusinessDays(start, end)).toBe(5)
  })
})
