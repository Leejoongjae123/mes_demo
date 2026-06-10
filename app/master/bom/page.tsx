import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { BomClient } from "./BomClient"

export default async function BomPage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const models = await prisma.productModel.findMany({ orderBy: { code: "asc" } })
  const items = await prisma.bomItem.findMany({
    include: { model: { select: { code: true } } },
    orderBy: [{ model: { code: "asc" } }, { partCode: "asc" }],
  })

  return (
    <div style={{ padding: "28px 32px" }}>
      <BomClient models={models} initialItems={items} />
    </div>
  )
}
