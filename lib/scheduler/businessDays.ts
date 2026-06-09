export function addBusinessDays(date: Date, days: number): Date {
  if (days === 0) return new Date(date)
  const result = new Date(date)
  let added = 0
  const direction = days > 0 ? 1 : -1
  const target = Math.abs(days)
  while (added < target) {
    result.setDate(result.getDate() + direction)
    const dow = result.getDay()
    if (dow !== 0 && dow !== 6) added++
  }
  return result
}

export function subtractBusinessDays(date: Date, days: number): Date {
  return addBusinessDays(date, -days)
}

export function countBusinessDays(start: Date, end: Date): number {
  let count = 0
  const current = new Date(start)
  while (current <= end) {
    const dow = current.getDay()
    if (dow !== 0 && dow !== 6) count++
    current.setDate(current.getDate() + 1)
  }
  return count
}

export function isBusinessDay(date: Date): boolean {
  const dow = date.getDay()
  return dow !== 0 && dow !== 6
}

export function nextBusinessDay(date: Date): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + 1)
  while (!isBusinessDay(result)) {
    result.setDate(result.getDate() + 1)
  }
  return result
}
