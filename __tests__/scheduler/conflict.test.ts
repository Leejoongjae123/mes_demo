import { describe, it, expect, vi } from "vitest"

vi.mock("@/lib/prisma", () => ({ prisma: {} }))

import { isOverlapping } from "@/lib/scheduler/conflict"

describe("isOverlapping", () => {
  it("should detect overlapping ranges", () => {
    const a = { start: new Date("2026-06-09"), end: new Date("2026-06-11") }
    const b = { start: new Date("2026-06-10"), end: new Date("2026-06-13") }
    expect(isOverlapping(a.start, a.end, b.start, b.end)).toBe(true)
  })

  it("should detect non-overlapping ranges", () => {
    const a = { start: new Date("2026-06-09"), end: new Date("2026-06-10") }
    const b = { start: new Date("2026-06-11"), end: new Date("2026-06-12") }
    expect(isOverlapping(a.start, a.end, b.start, b.end)).toBe(false)
  })

  it("should treat adjacent ranges as non-overlapping", () => {
    const a = { start: new Date("2026-06-09"), end: new Date("2026-06-10") }
    const b = { start: new Date("2026-06-10"), end: new Date("2026-06-11") }
    expect(isOverlapping(a.start, a.end, b.start, b.end)).toBe(false)
  })
})
