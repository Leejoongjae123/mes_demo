import { NextRequest, NextResponse } from "next/server"
import { bomItems, productModels, generateId } from "@/lib/dummy-data"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const modelId = searchParams.get("modelId")
  const filtered = modelId ? bomItems.filter((b) => b.modelId === modelId) : bomItems
  const items = filtered
    .map((b) => {
      const model = productModels.find((m) => m.id === b.modelId)
      return { ...b, model: model ? { code: model.code } : null }
    })
    .sort((a, b) => a.partCode.localeCompare(b.partCode))
  return NextResponse.json(items)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const item = {
    id: generateId(),
    modelId: body.modelId,
    partCode: body.partCode,
    partName: body.partName,
    quantity: Number(body.quantity),
  }
  bomItems.push(item)
  return NextResponse.json(item, { status: 201 })
}
