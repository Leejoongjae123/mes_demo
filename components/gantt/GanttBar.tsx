interface Props {
  colStart: number
  colEnd: number
  stage: string
  label: string
  isConflict?: boolean
  isUrgent?: boolean
}

const STAGE_COLORS: Record<string, string> = {
  CORE:     "bg-blue-500",
  TANK:     "bg-emerald-500",
  ASSEMBLY: "bg-amber-500",
}

export function GanttBar({ colStart, colEnd, stage, label, isConflict, isUrgent }: Props) {
  if (colStart >= colEnd) return null
  const baseColor = isConflict ? "bg-red-500" : (STAGE_COLORS[stage] ?? "bg-gray-400")
  return (
    <div
      style={{ gridColumn: `${colStart} / ${colEnd}` }}
      className={`${baseColor} text-white text-xs rounded mx-0.5 my-1 px-1.5 py-0.5 truncate flex items-center gap-1`}
      title={label}
    >
      {isUrgent && <span className="text-orange-200">⚡</span>}
      <span className="truncate">{label}</span>
    </div>
  )
}
