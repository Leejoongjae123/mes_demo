"use client"

interface Props {
  label: string
  value: string | number
  sub?: string
  accent?: "green" | "red" | "blue" | "orange"
}

// Minimal: primary color for value, gray for everything else
// Only `red` gets a distinct warning treatment; others use primary blue
const VALUE_COLOR: Record<string, string> = {
  blue:   "var(--primary)",
  green:  "#16A34A",
  red:    "#DC2626",
  orange: "var(--primary)",   // consolidate orange → primary
}

export function KpiCard({ label, value, sub, accent = "blue" }: Props) {
  const valueColor = VALUE_COLOR[accent]
  const isDanger   = accent === "red"

  return (
    <div
      style={{
        background: "white",
        border: `1px solid ${isDanger ? "rgba(220,38,38,0.2)" : "var(--border)"}`,
        borderRadius: "var(--radius-lg)",
        padding: "16px 18px",
        boxShadow: "var(--shadow-sm)",
        transition: "box-shadow 0.15s, transform 0.15s",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement
        el.style.boxShadow = "var(--shadow)"
        el.style.transform = "translateY(-1px)"
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement
        el.style.boxShadow = "var(--shadow-sm)"
        el.style.transform = "translateY(0)"
      }}
    >
      <p style={{
        fontSize: 11, fontWeight: 600, color: "var(--text-4)",
        letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 10,
      }}>
        {label}
      </p>
      <p style={{
        fontSize: 34, fontWeight: 800,
        color: valueColor,
        letterSpacing: "-0.04em", lineHeight: 1,
      }}>
        {value}
      </p>
      {sub && (
        <p style={{ fontSize: 11, color: "var(--text-4)", marginTop: 6 }}>{sub}</p>
      )}
    </div>
  )
}
