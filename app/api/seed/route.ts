import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { runSeed } from "@/lib/seed-runner"

export async function POST() {
  const session = await auth()
  if (!session || (session.user as { role?: string })?.role !== "MANAGER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  await runSeed()
  return NextResponse.json({ ok: true })
}
