"use client"
import Link from "next/link"
import { Table, Chip } from "@heroui/react"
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

const STAGE_LABEL: Record<string, string> = { CORE: "코어", TANK: "탱크", ASSEMBLY: "조립" }

export function OrderTable({ orders }: { orders: Order[] }) {
  return (
    <div style={{
      background: "white",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      overflow: "hidden",
      boxShadow: "var(--shadow-sm)",
    }}>
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="주문 목록">
            <Table.Header>
              <Table.Column isRowHeader>주문번호</Table.Column>
              <Table.Column>모델</Table.Column>
              <Table.Column>수량</Table.Column>
              <Table.Column>납기일</Table.Column>
              <Table.Column>코어</Table.Column>
              <Table.Column>탱크</Table.Column>
              <Table.Column>조립</Table.Column>
              <Table.Column>상태</Table.Column>
              <Table.Column> </Table.Column>
            </Table.Header>
            <Table.Body>
              {orders.map((order) => {
                const core = order.schedules.find((s) => s.stage === "CORE")
                const tank = order.schedules.find((s) => s.stage === "TANK")
                const asm  = order.schedules.find((s) => s.stage === "ASSEMBLY")
                const dueDate = new Date(order.dueDate)
                const isOverdue = dueDate < new Date() && order.status !== "COMPLETED"

                return (
                  <Table.Row key={order.id}>
                    <Table.Cell>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        {order.isUrgent && (
                          <Chip color="warning" className="text-xs px-1.5 py-0 h-auto font-bold">긴급</Chip>
                        )}
                        <span style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 600, color: "var(--text-2)" }}>
                          {order.orderNo}
                        </span>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-1)" }}>{order.model.code}</div>
                        <div style={{ fontSize: 11, color: "var(--text-4)" }}>{order.model.name}</div>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{ fontSize: 12, color: "var(--text-2)" }}>{order.quantity}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{
                        fontSize: 12,
                        color: isOverdue ? "var(--red)" : "var(--text-2)",
                        fontWeight: isOverdue ? 700 : 400,
                      }}>
                        {dueDate.toLocaleDateString("ko-KR")}
                      </span>
                    </Table.Cell>
                    {[core, tank, asm].map((s, i) => (
                      <Table.Cell key={i}>
                        <span style={{ fontSize: 11, color: "var(--text-3)", fontFamily: "monospace" }}>
                          {s ? new Date(s.plannedStart).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) : "—"}
                        </span>
                      </Table.Cell>
                    ))}
                    <Table.Cell>
                      <StatusBadge status={order.status} />
                    </Table.Cell>
                    <Table.Cell>
                      <Link
                        href={`/schedule/${order.id}`}
                        style={{
                          fontSize: 12, color: "var(--primary)", fontWeight: 500,
                          textDecoration: "none", padding: "3px 8px",
                          borderRadius: 5, background: "var(--primary-light)",
                          transition: "background 0.15s",
                        }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--primary-muted)" }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--primary-light)" }}
                      >
                        상세 →
                      </Link>
                    </Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </div>
  )
}
