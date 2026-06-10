import { NextRequest, NextResponse } from "next/server"
import { productModels, generateId } from "@/lib/dummy-data"

export async function GET() {
  const sorted = [...productModels].sort((a, b) => a.code.localeCompare(b.code))
  return NextResponse.json(sorted)
}

export async function POST(req: NextRequest) {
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
