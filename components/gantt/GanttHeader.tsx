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
            className={`text-center text-xs py-1 border-r border-gray-200 ${
              isToday ? "bg-blue-50 font-bold text-blue-700" : "text-gray-500"
            }`}
          >
            <div>{`${d.getMonth() + 1}/${d.getDate()}`}</div>
            <div className="text-gray-400">{DOW_KO[d.getDay()]}</div>
          </div>
        )
      })}
    </>
  )
}
