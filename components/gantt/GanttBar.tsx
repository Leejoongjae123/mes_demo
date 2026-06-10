interface Props {
  colStart: number
  colEnd: number
  stage: string
  label: string
  isConflict?: boolean
  isUrgent?: boolean
  isDragging?: boolean
  isGhost?: boolean
  onDragStart?: (e: React.DragEvent) => void
  onDragEnd?: (e: React.DragEvent) => void
}

// Monochrome blue family – lighter = further in pipeline
const STAGE_STYLE: Record<string, { bg: string; text: string; border: string }> = {
  CORE:     { bg: "#1E40AF", text: "#EFF6FF", border: "#1D4ED8" },
  TANK:     { bg: "#2563EB", text: "#EFF6FF", border: "#3B82F6" },
  ASSEMBLY: { bg: "#60A5FA", text: "#1E3A8A", border: "#93C5FD" },
}

export function GanttBar({
  colStart, colEnd, stage, label,
  isConflict, isUrgent, isDragging, isGhost, onDragStart, onDragEnd,
}: Props) {
  if (colStart >= colEnd) return null

  const style = isConflict
    ? { bg: "#FEE2E2", text: "#991B1B", border: "#FCA5A5" }
    : (STAGE_STYLE[stage] ?? { bg: "#CBD5E1", text: "#1E293B", border: "#94A3B8" })

  return (
    <div
      style={{
        gridColumn: `${colStart} / ${colEnd}`,
        background: isGhost ? "transparent" : style.bg,
        border: `1px solid ${isGhost ? style.border : "transparent"}`,
        borderRadius: 4,
        margin: "3px 2px",
        padding: "2px 6px",
        fontSize: 11,
        fontWeight: 600,
        color: isGhost ? style.border : style.text,
        display: "flex",
        alignItems: "center",
        gap: 4,
        overflow: "hidden",
        cursor: isGhost ? "default" : "grab",
        opacity: isDragging ? 0.3 : isGhost ? 0.6 : 1,
        userSelect: "none",
        transition: "opacity 0.15s",
        letterSpacing: "0.01em",
        boxShadow: isDragging ? "none" : isGhost ? "none" : "0 1px 2px rgba(0,0,0,0.1)",
      }}
      draggable={!isGhost}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      title={label}
    >
      {isUrgent && !isGhost && (
        <span style={{ fontSize: 9, opacity: 0.8, flexShrink: 0 }}>●</span>
      )}
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {label}
      </span>
    </div>
  )
}
