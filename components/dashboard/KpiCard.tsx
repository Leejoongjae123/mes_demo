interface Props {
  label: string
  value: string | number
  sub?: string
  accent?: "green" | "red" | "blue" | "orange"
}

const ACCENT_CLASSES: Record<string, string> = {
  green:  "border-l-green-500 bg-green-50",
  red:    "border-l-red-500 bg-red-50",
  blue:   "border-l-blue-500 bg-blue-50",
  orange: "border-l-orange-500 bg-orange-50",
}

export function KpiCard({ label, value, sub, accent = "blue" }: Props) {
  return (
    <div className={`border-l-4 rounded-lg p-4 ${ACCENT_CLASSES[accent]}`}>
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}
