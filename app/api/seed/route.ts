import { NextResponse } from "next/server"

export async function POST() {
  // No-op: data is in-memory and pre-seeded
  return NextResponse.json({ ok: true })
}
