interface Conflict {
  stage: string
  conflictingOrderId: string
}

export function ConflictAlert({ conflicts }: { conflicts: Conflict[] }) {
  if (conflicts.length === 0) return null
  return (
    <div className="border border-red-300 bg-red-50 rounded p-3 text-sm text-red-700">
      <strong>⚠ 일정 충돌 감지</strong>
      <ul className="mt-1 list-disc list-inside">
        {conflicts.map((c, i) => (
          <li key={i}>
            {c.stage} 공정 — 주문 {c.conflictingOrderId.slice(-6)}과 중복
          </li>
        ))}
      </ul>
    </div>
  )
}
