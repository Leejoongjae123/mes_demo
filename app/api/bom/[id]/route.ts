import { NextRequest, NextResponse } from "next/server"
import { bomItems } from "@/lib/dummy-data"

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const idx = bomItems.findIndex((b) => b.id === id)
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 })
  bomItems.splice(idx, 1)
  return NextResponse.json({ ok: true })
}
