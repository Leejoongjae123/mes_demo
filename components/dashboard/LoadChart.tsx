"use client"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine
} from "recharts"

interface LoadData {
  date: string
  CORE: number
  TANK: number
  ASSEMBLY: number
}

export function LoadChart({ data }: { data: LoadData[] }) {
  return (
    <div style={{
      background: "white",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      padding: "18px 20px 14px",
      boxShadow: "var(--shadow-sm)",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: "linear-gradient(135deg, #EFF6FF, #DBEAFE)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M1.5 14.5h13M4 14.5V8.5M8 14.5V3.5M12 14.5V6.5" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-1)" }}>일별 공정 부하</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#10B981" }} />
          <span style={{ fontSize: 11, color: "var(--text-4)" }}>향후 14 영업일</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: -24, bottom: 0 }} barGap={2} barCategoryGap="30%">
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              border: "1px solid var(--border)",
              borderRadius: 8,
              boxShadow: "var(--shadow)",
              background: "white",
            }}
            cursor={{ fill: "rgba(241,245,249,0.8)" }}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, paddingTop: 10, color: "var(--text-3)" }}
            iconSize={8}
            iconType="circle"
          />
          <ReferenceLine
            y={5}
            stroke="#FCA5A5"
            strokeDasharray="4 4"
            label={{ value: "과부하", fill: "#EF4444", fontSize: 10 }}
          />
          <Bar dataKey="CORE"     name="코어" fill="#1E40AF" radius={[3, 3, 0, 0]} />
          <Bar dataKey="TANK"     name="탱크" fill="#2563EB" radius={[3, 3, 0, 0]} />
          <Bar dataKey="ASSEMBLY" name="조립" fill="#93C5FD" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
