const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING:     { label: "대기",   className: "bg-gray-100 text-gray-700" },
  IN_PROGRESS: { label: "진행",   className: "bg-blue-100 text-blue-700" },
  COMPLETED:   { label: "완료",   className: "bg-green-100 text-green-700" },
  DELAYED:     { label: "지연",   className: "bg-red-100 text-red-700" },
  URGENT:      { label: "긴급",   className: "bg-orange-100 text-orange-700" },
}

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? { label: status, className: "bg-gray-100 text-gray-600" }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  )
}
