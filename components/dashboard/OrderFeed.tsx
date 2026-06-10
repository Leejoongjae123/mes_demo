"use client"
import { Table, Chip } from "@heroui/react"
import Link from "next/link"
import { StatusBadge } from "@/components/schedule/StatusBadge"

interface Order {
  id: string
  orderNo: string
  status: string
  isUrgent: boolean
  dueDate: string
  model: { code: string }
}

export function OrderFeed({ orders }: { orders: Order[] }) {
  const rows = orders.slice(0, 10)

  return (
    <div style={{
      background: "white",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      overflow: "hidden",
      boxShadow: "var(--shadow-sm)",
    }}>
      {/* Header */}
      <div style={{
        padding: "14px 20px",
        borderBottom: "1px solid var(--border)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "linear-gradient(to right, #FAFBFC, white)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: "linear-gradient(135deg, #EFF6FF, #DBEAFE)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M2 4h12M2 8h8M2 12h5" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-1)" }}>최근 주문 현황</span>
        </div>
        <Chip color="default" className="text-xs">
          {orders.length}건
        </Chip>
      </div>

      {/* Table */}
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="최근 주문 목록">
            <Table.Header>
              <Table.Column isRowHeader>주문번호</Table.Column>
              <Table.Column>모델</Table.Column>
              <Table.Column>납기일</Table.Column>
              <Table.Column>상태</Table.Column>
            </Table.Header>
            <Table.Body>
              {rows.map((o) => (
                <Table.Row key={o.id}>
                  <Table.Cell>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {o.isUrgent && (
                        <Chip color="warning" className="text-xs font-bold px-1.5 py-0 h-auto">
                          긴급
                        </Chip>
                      )}
                      <Link
                        href={`/schedule/${o.id}`}
                        style={{
                          fontFamily: "monospace",
                          fontSize: 12, fontWeight: 600,
                          color: "var(--primary)",
                          textDecoration: "none",
                        }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.textDecoration = "underline" }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.textDecoration = "none" }}
                      >
                        {o.orderNo}
                      </Link>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <span style={{ fontSize: 12, color: "var(--text-3)", fontFamily: "monospace" }}>
                      {o.model.code}
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                      {new Date(o.dueDate).toLocaleDateString("ko-KR", { month: "short", day: "numeric" })}
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <StatusBadge status={o.status} />
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </div>
  )
}
