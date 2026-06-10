import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { productModels, generateId } from "@/lib/dummy-data"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const sorted = [...productModels].sort((a, b) => a.code.localeCompare(b.code))
  return NextResponse.json(sorted)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role
  if (!session || role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const body = await req.json()
  const model = {
    id: generateId(),
    code: body.code,
    name: body.name,
    category: body.category,
    assemblyHours: Number(body.assemblyHours),
  }
  productModels.push(model)
  return NextResponse.json(model, { status: 201 })
}
