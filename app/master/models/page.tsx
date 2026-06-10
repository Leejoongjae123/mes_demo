import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { productModels, orders, bomItems } from "@/lib/dummy-data"
import { ModelsClient } from "./ModelsClient"

export default async function ModelsPage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const models = [...productModels]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((m) => ({
      ...m,
      _count: {
        orders: orders.filter((o) => o.modelId === m.id).length,
        bomItems: bomItems.filter((b) => b.modelId === m.id).length,
      },
    }))

  return (
    <div style={{ padding: "28px 32px" }}>
      <ModelsClient models={models} />
    </div>
  )
}
