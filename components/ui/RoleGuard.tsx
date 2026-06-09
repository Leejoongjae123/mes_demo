"use client"
import { useSession } from "next-auth/react"

interface Props {
  allowedRoles: string[]
  children: React.ReactNode
}

export function RoleGuard({ allowedRoles, children }: Props) {
  const { data: session, status } = useSession()
  if (status === "loading") return <div className="p-8 text-gray-400">로딩 중...</div>
  const role = (session?.user as { role?: string })?.role ?? ""
  if (!allowedRoles.includes(role)) {
    return <div className="p-8 text-red-500">접근 권한이 없습니다.</div>
  }
  return <>{children}</>
}
