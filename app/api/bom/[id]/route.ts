import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { bomItems } from "@/lib/dummy-data"

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  const idx = bomItems.findIndex((b) => b.id === id)
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 })
  bomItems.splice(idx, 1)
  return NextResponse.json({ ok: true })
}
