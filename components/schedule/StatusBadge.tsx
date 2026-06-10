// Minimal status badge – primary blue for active, gray otherwise, red only for errors
const STATUS_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  PENDING:     { label: "대기",  bg: "#F1F5F9", color: "#64748B" },
  IN_PROGRESS: { label: "진행",  bg: "var(--primary-light)", color: "var(--primary)" },
  COMPLETED:   { label: "완료",  bg: "#F0FDF4", color: "#16A34A" },
  DELAYED:     { label: "지연",  bg: "#FEF2F2", color: "#DC2626" },
  URGENT:      { label: "긴급",  bg: "#FFF7ED", color: "#EA580C" },
}

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, bg: "#F1F5F9", color: "#64748B" }
  return (
    <span style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "2px 8px",
      borderRadius: 5,
      fontSize: 11,
      fontWeight: 600,
      color: cfg.color,
      background: cfg.bg,
      letterSpacing: "0.01em",
      whiteSpace: "nowrap",
    }}>
      {cfg.label}
    </span>
  )
}
