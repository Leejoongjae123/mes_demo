"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"

const NAV_ITEMS = [
  { href: "/dashboard",        label: "대시보드",      roles: ["MANAGER", "EXECUTIVE"] },
  { href: "/schedule",         label: "생산계획",      roles: ["MANAGER"] },
  { href: "/process/core",     label: "코어 공정",     roles: ["MANAGER", "WORKER_CORE"] },
  { href: "/process/tank",     label: "탱크 공정",     roles: ["MANAGER", "WORKER_TANK"] },
  { href: "/process/assembly", label: "조립 공정",     roles: ["MANAGER", "WORKER_ASM"] },
  { href: "/master/models",    label: "모델 기준정보", roles: ["MANAGER"] },
  { href: "/master/bom",       label: "BOM 관리",      roles: ["MANAGER"] },
  { href: "/import",           label: "엑셀 연동",     roles: ["MANAGER"] },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = (session?.user as { role?: string })?.role ?? ""

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role))

  return (
    <aside className="w-56 bg-gray-900 text-white flex flex-col min-h-screen shrink-0">
      <div className="px-4 py-5 border-b border-gray-700">
        <h1 className="text-sm font-bold text-blue-400">MES 생산계획</h1>
        <p className="text-xs text-gray-400 mt-1">{session?.user?.name}</p>
      </div>
      <nav className="flex-1 py-4">
        {visibleItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`block px-4 py-2.5 text-sm transition-colors ${
              pathname.startsWith(item.href)
                ? "bg-blue-600 text-white"
                : "text-gray-300 hover:bg-gray-800"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="m-4 text-xs text-gray-400 hover:text-white text-left"
      >
        로그아웃
      </button>
    </aside>
  )
}
