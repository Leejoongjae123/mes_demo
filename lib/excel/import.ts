import * as XLSX from "xlsx"

export interface OrderRow {
  orderNo: string
  modelCode: string
  quantity: number
  dueDate: string
  isUrgent: boolean
}

export interface ModelRow {
  code: string
  name: string
  category: string
  assemblyHours: number
}

export interface BomRow {
  modelCode: string
  partCode: string
  partName: string
  quantity: number
}

export function parseOrdersExcel(buffer: ArrayBuffer): OrderRow[] {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
  return rows
    .map((row) => ({
      orderNo: String(row["주문번호"] ?? row["orderNo"] ?? ""),
      modelCode: String(row["모델코드"] ?? row["modelCode"] ?? ""),
      quantity: Number(row["수량"] ?? row["quantity"] ?? 1),
      dueDate: String(row["납기일"] ?? row["dueDate"] ?? ""),
      isUrgent: Boolean(row["긴급"] ?? row["isUrgent"] ?? false),
    }))
    .filter((r) => r.orderNo && r.modelCode)
}

export function parseModelsExcel(buffer: ArrayBuffer): ModelRow[] {
  const wb = XLSX.read(buffer, { type: "array" })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
  return rows
    .map((row) => ({
      code: String(row["코드"] ?? row["code"] ?? ""),
      name: String(row["모델명"] ?? row["name"] ?? ""),
      category: String(row["카테고리"] ?? row["category"] ?? "HE"),
      assemblyHours: Number(row["조립공수"] ?? row["assemblyHours"] ?? 8),
    }))
    .filter((r) => r.code)
}

export function parseBomExcel(buffer: ArrayBuffer): BomRow[] {
  const wb = XLSX.read(buffer, { type: "array" })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
  return rows
    .map((row) => ({
      modelCode: String(row["모델코드"] ?? row["modelCode"] ?? ""),
      partCode: String(row["부품코드"] ?? row["partCode"] ?? ""),
      partName: String(row["부품명"] ?? row["partName"] ?? ""),
      quantity: Number(row["수량"] ?? row["quantity"] ?? 1),
    }))
    .filter((r) => r.modelCode && r.partCode)
}
