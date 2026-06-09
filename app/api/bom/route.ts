import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const modelId = searchParams.get("modelId")
  const items = await prisma.bomItem.findMany({
    where: modelId ? { modelId } : undefined,
    include: { model: { select: { code: true } } },
    orderBy: { partCode: "asc" },
  })
  return NextResponse.json(items)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const body = await req.json()
  const item = await prisma.bomItem.create({
    data: {
      modelId: body.modelId,
      partCode: body.partCode,
      partName: body.partName,
      quantity: Number(body.quantity),
    },
  })
  return NextResponse.json(item, { status: 201 })
}
