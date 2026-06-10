"use client"
import { useState } from "react"
import { Table } from "@heroui/react"
import Link from "next/link"
import { StatusBadge } from "./StatusBadge"

interface Schedule {
  id: string
  stage: string
  plannedStart: string
  plannedEnd: string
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

type Stage = "CORE" | "TANK" | "ASSEMBLY"

const STAGES: { key: Stage; label: string; short: string }[] = [
  { key: "CORE",     label: "코어 공정", short: "코어" },
  { key: "TANK",     label: "탱크 공정", short: "탱크" },
  { key: "ASSEMBLY", label: "조립 공정", short: "조립" },
]

function stageCount(orders: Order[], stage: Stage) {
  return orders.filter((o) => o.schedules.some((s) => s.stage === stage)).length
}

function stageInProgress(orders: Order[], stage: Stage) {
  return orders.filter((o) =>
    o.schedules.some((s) => s.stage === stage && s.status === "IN_PROGRESS")
  ).length
}

export function StageOrderPanel({ orders }: { orders: Order[] }) {
  const [active, setActive] = useState<Stage>("CORE")

  const stageOrders = orders.filter((o) => o.schedules.some((s) => s.stage === active))
  const now = new Date()

  return (
    <div style={{
      background: "white",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-lg)",
      overflow: "hidden",
      boxShadow: "var(--shadow-sm)",
    }}>
      {/* Tabs */}
      <div style={{
        display: "flex",
        borderBottom: "1px solid var(--border)",
      }}>
        {STAGES.map((s) => {
          const count      = stageCount(orders, s.key)
          const inProgress = stageInProgress(orders, s.key)
          const isActive   = active === s.key

          return (
            <button
              key={s.key}
              onClick={() => setActive(s.key)}
              style={{
                flex: 1,
                padding: "11px 12px",
                border: "none",
                borderBottom: isActive ? "2px solid var(--primary)" : "2px solid transparent",
                background: "transparent",
                cursor: "pointer",
                transition: "all 0.12s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <span style={{
                fontSize: 12,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? "var(--primary)" : "var(--text-3)",
                transition: "color 0.12s",
              }}>
                {s.short}
              </span>
              <span style={{
                fontSize: 11, padding: "1px 7px",
                borderRadius: 10,
                background: isActive ? "var(--primary-light)" : "var(--border-subtle)",
                color: isActive ? "var(--primary)" : "var(--text-4)",
                fontWeight: 600,
                transition: "all 0.12s",
              }}>
                {count}
              </span>
              {inProgress > 0 && (
                <span style={{
                  width: 6, height: 6, borderRadius: "50%",
                  background: "var(--primary)",
                  boxShadow: "0 0 4px var(--primary)",
                  flexShrink: 0,
                }} />
              )}
            </button>
          )
        })}
      </div>

      {/* Table */}
      {stageOrders.length === 0 ? (
        <div style={{
          padding: "40px 20px", textAlign: "center",
          color: "var(--text-4)", fontSize: 13,
        }}>
          배정된 주문이 없습니다
        </div>
      ) : (
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="공정별 주문">
              <Table.Header>
                <Table.Column isRowHeader>주문번호</Table.Column>
                <Table.Column>모델</Table.Column>
                <Table.Column>수량</Table.Column>
                <Table.Column>예정시작</Table.Column>
                <Table.Column>예정종료</Table.Column>
                <Table.Column>납기일</Table.Column>
                <Table.Column>상태</Table.Column>
              </Table.Header>
              <Table.Body>
                {stageOrders.map((order) => {
                  const sched     = order.schedules.find((s) => s.stage === active)!
                  const dueDate   = new Date(order.dueDate)
                  const schedEnd  = new Date(sched.plannedEnd)
                  const isLate    = schedEnd > dueDate && sched.status !== "COMPLETED"
                  const isOverdue = dueDate < now && sched.status !== "COMPLETED"

                  return (
                    <Table.Row key={order.id}>
                      <Table.Cell>
                        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                          {order.isUrgent && (
                            <span style={{
                              width: 5, height: 5, borderRadius: "50%",
                              background: "var(--orange)", flexShrink: 0,
                            }} />
                          )}
                          <Link
                            href={`/schedule/${order.id}`}
                            style={{
                              fontFamily: "monospace", fontSize: 12, fontWeight: 700,
                              color: "var(--primary)", textDecoration: "none",
                            }}
                            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.textDecoration = "underline" }}
                            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.textDecoration = "none" }}
                          >
                            {order.orderNo}
                          </Link>
                        </div>
                      </Table.Cell>
                      <Table.Cell>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-1)" }}>{order.model.code}</div>
                          <div style={{ fontSize: 10, color: "var(--text-4)" }}>{order.model.name}</div>
                        </div>
                      </Table.Cell>
                      <Table.Cell>
                        <span style={{ fontSize: 12, fontFamily: "monospace" }}>{order.quantity}</span>
                      </Table.Cell>
                      <Table.Cell>
                        <span style={{ fontSize: 11, color: "var(--text-3)", fontFamily: "monospace" }}>
                          {new Date(sched.plannedStart).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })}
                        </span>
                      </Table.Cell>
                      <Table.Cell>
                        <span style={{
                          fontSize: 11, fontFamily: "monospace",
                          color: isLate ? "#DC2626" : "var(--text-3)",
                          fontWeight: isLate ? 700 : 400,
                        }}>
                          {new Date(sched.plannedEnd).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })}
                        </span>
                      </Table.Cell>
                      <Table.Cell>
                        <span style={{
                          fontSize: 11, fontFamily: "monospace",
                          color: isOverdue ? "#DC2626" : "var(--text-3)",
                          fontWeight: isOverdue ? 700 : 400,
                        }}>
                          {dueDate.toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })}
                        </span>
                      </Table.Cell>
                      <Table.Cell>
                        <StatusBadge status={sched.status} />
                      </Table.Cell>
                    </Table.Row>
                  )
                })}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      )}
    </div>
  )
}
