import { StatusBadge } from "@/components/schedule/StatusBadge"
import Link from "next/link"

interface Order {
  id: string
  orderNo: string
  status: string
  isUrgent: boolean
  dueDate: string
  model: { code: string }
}

export function OrderFeed({ orders }: { orders: Order[] }) {
  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b font-semibold text-sm">최근 주문 현황</div>
      <ul className="divide-y">
        {orders.slice(0, 10).map((o) => (
          <li key={o.id} className="px-4 py-2.5 flex items-center justify-between hover:bg-gray-50">
            <div className="flex items-center gap-2 text-sm">
              {o.isUrgent && <span className="text-orange-500 text-xs">⚡</span>}
              <Link href={`/schedule/${o.id}`} className="font-mono text-xs hover:underline text-blue-600">
                {o.orderNo}
              </Link>
              <span className="text-gray-500 text-xs">{o.model.code}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400">
                {new Date(o.dueDate).toLocaleDateString("ko-KR", { month: "short", day: "numeric" })}
              </span>
              <StatusBadge status={o.status} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
