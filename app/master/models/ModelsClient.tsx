"use client"
import { useState } from "react"
import { Table, Chip, Button } from "@heroui/react"
import { ModelForm } from "@/components/master/ModelForm"

interface Model {
  id: string
  code: string
  name: string
  category: string
  assemblyHours: number
  _count: { orders: number; bomItems: number }
}

export function ModelsClient({ models }: { models: Model[] }) {
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState<Model | undefined>()

  return (
    <>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em" }}>
            모델 기준정보
          </h1>
          <p style={{ fontSize: 12, color: "var(--text-4)", marginTop: 3 }}>총 {models.length}종 등록</p>
        </div>
        <Button
          onPress={() => { setEditTarget(undefined); setShowForm(true) }}
          style={{
            background: "linear-gradient(135deg, #2563EB, #1D4ED8)",
            color: "white", border: "none",
            padding: "9px 18px", borderRadius: 8,
            fontSize: 13, fontWeight: 600, cursor: "pointer",
            boxShadow: "0 4px 12px rgba(37,99,235,0.3)",
            display: "flex", alignItems: "center", gap: 6,
          }}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
            <path d="M8 2v12M2 8h12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          모델 추가
        </Button>
      </div>

      {/* Table */}
      <div style={{
        background: "white",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        boxShadow: "var(--shadow-sm)",
      }}>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="모델 기준정보">
              <Table.Header>
                <Table.Column isRowHeader>코드</Table.Column>
                <Table.Column>모델명</Table.Column>
                <Table.Column>카테고리</Table.Column>
                <Table.Column>조립공수</Table.Column>
                <Table.Column>주문수</Table.Column>
                <Table.Column>BOM</Table.Column>
                <Table.Column> </Table.Column>
              </Table.Header>
              <Table.Body>
                {models.map((m) => (
                  <Table.Row key={m.id}>
                    <Table.Cell>
                      <span style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 700, color: "var(--primary)" }}>
                        {m.code}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-1)" }}>{m.name}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <Chip color="default" className="text-xs">{m.category}</Chip>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{ fontSize: 12, color: "var(--text-2)", fontFamily: "monospace" }}>
                        {m.assemblyHours}h
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{
                        fontSize: 12, fontWeight: 600,
                        color: m._count.orders > 0 ? "var(--primary)" : "var(--text-4)",
                      }}>
                        {m._count.orders}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{
                        fontSize: 12, fontWeight: 600,
                        color: m._count.bomItems > 0 ? "var(--green)" : "var(--text-4)",
                      }}>
                        {m._count.bomItems}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <button
                        onClick={() => { setEditTarget(m); setShowForm(true) }}
                        style={{
                          fontSize: 12, color: "var(--primary)", fontWeight: 500,
                          background: "var(--primary-light)", border: "none",
                          padding: "3px 10px", borderRadius: 6, cursor: "pointer",
                          transition: "background 0.15s",
                        }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--primary-muted)" }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--primary-light)" }}
                      >
                        수정
                      </button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>

      {showForm && (
        <ModelForm initial={editTarget} onClose={() => setShowForm(false)} />
      )}
    </>
  )
}
