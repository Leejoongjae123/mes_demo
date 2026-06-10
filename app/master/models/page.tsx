import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ModelsClient } from "./ModelsClient"

export default async function ModelsPage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const models = await prisma.productModel.findMany({
    orderBy: { code: "asc" },
    include: { _count: { select: { orders: true, bomItems: true } } },
  })

  return (
    <div style={{ padding: "28px 32px" }}>
      <ModelsClient models={models} />
    </div>
  )
}
