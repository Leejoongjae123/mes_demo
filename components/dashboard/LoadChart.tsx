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
    <div className="bg-white rounded-lg border p-4">
      <h3 className="font-semibold text-sm text-gray-700 mb-3">일별 공정 부하 (건수)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine
            y={5}
            stroke="#ef4444"
            strokeDasharray="4 4"
            label={{ value: "과부하", fill: "#ef4444", fontSize: 10 }}
          />
          <Bar dataKey="CORE" name="코어" fill="#3b82f6" radius={[2, 2, 0, 0]} />
          <Bar dataKey="TANK" name="탱크" fill="#10b981" radius={[2, 2, 0, 0]} />
          <Bar dataKey="ASSEMBLY" name="조립" fill="#f59e0b" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
