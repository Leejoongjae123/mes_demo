import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

export async function POST() {
  const session = await auth()
  if (!session || (session.user as { role?: string })?.role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  // No-op: data is in-memory and pre-seeded
  return NextResponse.json({ ok: true })
}
