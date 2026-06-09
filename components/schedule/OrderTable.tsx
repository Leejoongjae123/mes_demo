"use client"
import Link from "next/link"
import { StatusBadge } from "./StatusBadge"

interface Schedule {
  stage: string
  plannedStart: string
  status: string
}

interface Order {
  id: string
  orderNo: string
  status: string
  isUrgent: boolean
  quantity: number
  dueDate: string
  model: { code: string; name: string }
  schedules: Schedule[]
}

export function OrderTable({ orders }: { orders: Order[] }) {
  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b">
          <tr>
            <th className="px-3 py-2 text-left font-medium text-gray-600">주문번호</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">모델</th>
            <th className="px-3 py-2 text-center font-medium text-gray-600">수량</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">납기일</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">코어</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">탱크</th>
            <th className="px-3 py-2 text-left font-medium text-gray-600">조립</th>
            <th className="px-3 py-2 text-center font-medium text-gray-600">상태</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const core = order.schedules.find((s) => s.stage === "CORE")
            const tank = order.schedules.find((s) => s.stage === "TANK")
            const asm = order.schedules.find((s) => s.stage === "ASSEMBLY")
            const dueDate = new Date(order.dueDate)
            const isOverdue = dueDate < new Date() && order.status !== "COMPLETED"

            return (
              <tr key={order.id} className="border-b hover:bg-gray-50">
                <td className="px-3 py-2 font-mono text-xs">
                  {order.isUrgent && <span className="text-orange-500 mr-1">⚡</span>}
                  {order.orderNo}
                </td>
                <td className="px-3 py-2">
                  <div className="font-medium text-xs">{order.model.code}</div>
                  <div className="text-xs text-gray-400">{order.model.name}</div>
                </td>
                <td className="px-3 py-2 text-center text-xs">{order.quantity}</td>
                <td className={`px-3 py-2 text-xs ${isOverdue ? "text-red-600 font-bold" : ""}`}>
                  {dueDate.toLocaleDateString("ko-KR")}
                </td>
                {[core, tank, asm].map((s, i) => (
                  <td key={i} className="px-3 py-2 text-xs text-gray-500">
                    {s ? new Date(s.plannedStart).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) : "-"}
                  </td>
                ))}
                <td className="px-3 py-2 text-center">
                  <StatusBadge status={order.status} />
                </td>
                <td className="px-3 py-2">
                  <Link href={`/schedule/${order.id}`} className="text-blue-600 text-xs hover:underline">
                    상세
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
