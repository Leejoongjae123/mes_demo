import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { productModels, bomItems } from "@/lib/dummy-data"
import { BomClient } from "./BomClient"

export default async function BomPage() {
  const session = await auth()
  if (!session) redirect("/login")
  const role = (session.user as { role?: string })?.role
  if (role !== "MANAGER") redirect("/dashboard")

  const models = [...productModels].sort((a, b) => a.code.localeCompare(b.code))
  const items = bomItems
    .map((b) => {
      const model = productModels.find((m) => m.id === b.modelId)
      return { ...b, model: model ? { code: model.code } : { code: "" } }
    })
    .sort((a, b) => {
      const codeCmp = a.model.code.localeCompare(b.model.code)
      return codeCmp !== 0 ? codeCmp : a.partCode.localeCompare(b.partCode)
    })

  return (
    <div style={{ padding: "28px 32px" }}>
      <BomClient models={models} initialItems={items} />
    </div>
  )
}
