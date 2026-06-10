const DOW_KO = ["일", "월", "화", "수", "목", "금", "토"]

export function getBusinessDayDates(start: Date, count: number): Date[] {
  const dates: Date[] = []
  const current = new Date(start)
  while (dates.length < count) {
    const dow = current.getDay()
    if (dow !== 0 && dow !== 6) dates.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }
  return dates
}

interface Props {
  startDate: Date
  totalDays: number
}

export function GanttHeader({ startDate, totalDays }: Props) {
  const dates = getBusinessDayDates(startDate, totalDays)
  return (
    <>
      {dates.map((d, i) => {
        const isToday = d.toDateString() === new Date().toDateString()
        return (
          <div
            key={i}
            style={{
              textAlign: "center",
              padding: "4px 2px",
              borderRight: "1px solid var(--border)",
              background: isToday ? "var(--primary-light)" : "transparent",
              fontSize: 10,
              color: isToday ? "var(--primary)" : "var(--text-4)",
              fontWeight: isToday ? 700 : 400,
              lineHeight: 1.3,
            }}
          >
            <div>{`${d.getMonth() + 1}/${d.getDate()}`}</div>
            <div style={{ opacity: 0.7 }}>{DOW_KO[d.getDay()]}</div>
          </div>
        )
      })}
    </>
  )
}
