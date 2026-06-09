import * as XLSX from "xlsx"

export function createScheduleExcel(
  schedules: {
    orderNo: string
    modelCode: string
    stage: string
    plannedStart: Date
    plannedEnd: Date
    status: string
    dueDate: Date
  }[]
): Buffer {
  const data = schedules.map((s) => ({
    주문번호: s.orderNo,
    모델코드: s.modelCode,
    공정: s.stage,
    계획시작: s.plannedStart.toLocaleDateString("ko-KR"),
    계획종료: s.plannedEnd.toLocaleDateString("ko-KR"),
    납기일: s.dueDate.toLocaleDateString("ko-KR"),
    상태: s.status,
  }))

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(data)
  ws["!cols"] = [14, 12, 10, 12, 12, 12, 10].map((w) => ({ wch: w }))
  XLSX.utils.book_append_sheet(wb, ws, "생산계획")
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }))
}
