"use client"
import { useState } from "react"
import { Table, Chip, Button } from "@heroui/react"

interface Model { id: string; code: string }
interface BomItem {
  id: string
  modelId: string
  partCode: string
  partName: string
  quantity: number
  model: { code: string }
}

const inputStyle: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 8,
  padding: "8px 12px",
  fontSize: 13,
  color: "var(--text-1)",
  background: "white",
  outline: "none",
  transition: "border-color 0.15s, box-shadow 0.15s",
}

function focusInput(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) {
  e.currentTarget.style.borderColor = "var(--primary)"
  e.currentTarget.style.boxShadow = "0 0 0 3px var(--primary-light)"
}
function blurInput(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) {
  e.currentTarget.style.borderColor = "var(--border)"
  e.currentTarget.style.boxShadow = "none"
}

export function BomClient({ models, initialItems }: { models: Model[]; initialItems: BomItem[] }) {
  const [items, setItems] = useState(initialItems)
  const [filterModel, setFilterModel] = useState("")
  const [newItem, setNewItem] = useState({ modelId: "", partCode: "", partName: "", quantity: 1 })

  const filtered = filterModel ? items.filter((i) => i.modelId === filterModel) : items

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch("/api/bom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newItem),
    })
    const item: BomItem & { modelId: string } = await res.json()
    const model = models.find((m) => m.id === item.modelId)
    setItems((prev) => [...prev, { ...item, model: { code: model?.code ?? "" } }])
    setNewItem({ modelId: newItem.modelId, partCode: "", partName: "", quantity: 1 })
  }

  async function handleDelete(id: string) {
    await fetch(`/api/bom/${id}`, { method: "DELETE" })
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em" }}>
            BOM 관리
          </h1>
          <p style={{ fontSize: 12, color: "var(--text-4)", marginTop: 3 }}>총 {items.length}건 등록</p>
        </div>
        <select
          value={filterModel}
          onChange={(e) => setFilterModel(e.target.value)}
          style={{ ...inputStyle, fontSize: 13 }}
          onFocus={focusInput}
          onBlur={blurInput}
        >
          <option value="">전체 모델</option>
          {models.map((m) => <option key={m.id} value={m.id}>{m.code}</option>)}
        </select>
      </div>

      {/* Add form */}
      <form onSubmit={handleAdd} style={{
        background: "white",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        padding: "16px 18px",
        marginBottom: 16,
        display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap",
        boxShadow: "var(--shadow-sm)",
      }}>
        <div>
          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-4)", marginBottom: 5, letterSpacing: "0.02em" }}>
            모델
          </label>
          <select
            value={newItem.modelId}
            onChange={(e) => setNewItem({ ...newItem, modelId: e.target.value })}
            style={{ ...inputStyle, width: 120 }}
            required
            onFocus={focusInput}
            onBlur={blurInput}
          >
            <option value="">선택</option>
            {models.map((m) => <option key={m.id} value={m.id}>{m.code}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-4)", marginBottom: 5 }}>부품코드</label>
          <input
            value={newItem.partCode}
            onChange={(e) => setNewItem({ ...newItem, partCode: e.target.value })}
            style={{ ...inputStyle, width: 110 }}
            placeholder="HE-P001"
            required
            onFocus={focusInput}
            onBlur={blurInput}
          />
        </div>
        <div style={{ flex: 1, minWidth: 160 }}>
          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-4)", marginBottom: 5 }}>부품명</label>
          <input
            value={newItem.partName}
            onChange={(e) => setNewItem({ ...newItem, partName: e.target.value })}
            style={{ ...inputStyle, width: "100%" }}
            required
            onFocus={focusInput}
            onBlur={blurInput}
          />
        </div>
        <div>
          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-4)", marginBottom: 5 }}>수량</label>
          <input
            type="number"
            min={0.1}
            step={0.1}
            value={newItem.quantity}
            onChange={(e) => setNewItem({ ...newItem, quantity: Number(e.target.value) })}
            style={{ ...inputStyle, width: 80 }}
            required
            onFocus={focusInput}
            onBlur={blurInput}
          />
        </div>
        <Button
          type="submit"
          style={{
            background: "linear-gradient(135deg, #2563EB, #1D4ED8)",
            color: "white", border: "none",
            padding: "8px 18px", borderRadius: 8,
            fontSize: 13, fontWeight: 600, cursor: "pointer",
            boxShadow: "0 4px 12px rgba(37,99,235,0.3)",
            display: "flex", alignItems: "center", gap: 5,
          }}
        >
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path d="M8 2v12M2 8h12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          추가
        </Button>
      </form>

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
            <Table.Content aria-label="BOM 목록">
              <Table.Header>
                <Table.Column isRowHeader>모델</Table.Column>
                <Table.Column>부품코드</Table.Column>
                <Table.Column>부품명</Table.Column>
                <Table.Column>수량</Table.Column>
                <Table.Column> </Table.Column>
              </Table.Header>
              <Table.Body>
                {filtered.map((item) => (
                  <Table.Row key={item.id}>
                    <Table.Cell>
                      <Chip color="accent" className="text-xs font-mono font-bold px-2 py-0 h-auto">
                        {item.model.code}
                      </Chip>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{ fontFamily: "monospace", fontSize: 12, color: "var(--text-2)", fontWeight: 600 }}>
                        {item.partCode}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{ fontSize: 13, color: "var(--text-1)" }}>{item.partName}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text-2)" }}>
                        {item.quantity}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <button
                        onClick={() => handleDelete(item.id)}
                        style={{
                          fontSize: 12, color: "var(--red)", fontWeight: 500,
                          background: "var(--red-bg)", border: "none",
                          padding: "3px 10px", borderRadius: 6, cursor: "pointer",
                          transition: "opacity 0.15s",
                        }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.opacity = "0.7" }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.opacity = "1" }}
                      >
                        삭제
                      </button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>
    </>
  )
}
