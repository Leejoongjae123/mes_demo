import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { productModels } from "@/lib/dummy-data"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  const body = await req.json()
  const idx = productModels.findIndex((m) => m.id === id)
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 })
  productModels[idx] = {
    ...productModels[idx],
    code: body.code ?? productModels[idx].code,
    name: body.name ?? productModels[idx].name,
    category: body.category ?? productModels[idx].category,
    assemblyHours: body.assemblyHours ? Number(body.assemblyHours) : productModels[idx].assemblyHours,
  }
  return NextResponse.json(productModels[idx])
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await params
  const idx = productModels.findIndex((m) => m.id === id)
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 })
  productModels.splice(idx, 1)
  return NextResponse.json({ ok: true })
}
