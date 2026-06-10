"use client"
import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { Avatar, Button, Chip } from "@heroui/react"

// ── Icons ────────────────────────────────────────────────────────────────────
function IcGrid() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="1.5" y="1.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="9.5" y="1.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="1.5" y="9.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4"/>
    </svg>
  )
}
function IcCalendar() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="1.5" y="3" width="13" height="11.5" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M5 1.5V4M11 1.5V4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
      <path d="M1.5 6.5H14.5" stroke="currentColor" strokeWidth="1.4"/>
    </svg>
  )
}
function IcSettings() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M8 1.5V3M8 13V14.5M14.5 8H13M3 8H1.5M12.36 3.64l-1.06 1.06M4.7 11.3l-1.06 1.06M12.36 12.36l-1.06-1.06M4.7 4.7L3.64 3.64"
        stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  )
}
function IcLayers() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M8 1.5L14.5 5L8 8.5L1.5 5L8 1.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
      <path d="M1.5 8L8 11.5L14.5 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M1.5 11L8 14.5L14.5 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
function IcBox() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M2 5l6-3.5L14 5v6l-6 3.5L2 11V5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
      <path d="M8 1.5V14.5M2 5l6 3.5 6-3.5" stroke="currentColor" strokeWidth="1.4"/>
    </svg>
  )
}
function IcDatabase() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <ellipse cx="8" cy="4" rx="5.5" ry="2.5" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M2.5 4v4c0 1.38 2.46 2.5 5.5 2.5s5.5-1.12 5.5-2.5V4" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M2.5 8v4c0 1.38 2.46 2.5 5.5 2.5s5.5-1.12 5.5-2.5V8" stroke="currentColor" strokeWidth="1.4"/>
    </svg>
  )
}
function IcList() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M6 4h8M6 8h8M6 12h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
      <circle cx="2.5" cy="4" r="1" fill="currentColor"/>
      <circle cx="2.5" cy="8" r="1" fill="currentColor"/>
      <circle cx="2.5" cy="12" r="1" fill="currentColor"/>
    </svg>
  )
}
function IcUpload() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M8 1.5v9M5 4.5L8 1.5l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M2.5 10.5v3h11v-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

// ── Nav data ─────────────────────────────────────────────────────────────────
type NavItem = {
  href: string
  label: string
  roles: string[]
  Icon: () => React.ReactElement
}

const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "OVERVIEW",
    items: [
      { href: "/dashboard",        label: "대시보드",      roles: ["MANAGER", "EXECUTIVE"], Icon: IcGrid },
      { href: "/schedule",         label: "생산계획",      roles: ["MANAGER"],              Icon: IcCalendar },
    ],
  },
  {
    label: "PROCESS",
    items: [
      { href: "/process/core",     label: "코어 공정",     roles: ["MANAGER", "WORKER_CORE"], Icon: IcSettings },
      { href: "/process/tank",     label: "탱크 공정",     roles: ["MANAGER", "WORKER_TANK"], Icon: IcLayers },
      { href: "/process/assembly", label: "조립 공정",     roles: ["MANAGER", "WORKER_ASM"],  Icon: IcBox },
    ],
  },
  {
    label: "MASTER",
    items: [
      { href: "/master/models",    label: "모델 기준정보", roles: ["MANAGER"], Icon: IcDatabase },
      { href: "/master/bom",       label: "BOM 관리",      roles: ["MANAGER"], Icon: IcList },
      { href: "/import",           label: "엑셀 연동",     roles: ["MANAGER"], Icon: IcUpload },
    ],
  },
]

const ROLE_LABELS: Record<string, string> = {
  MANAGER:     "생산관리자",
  EXECUTIVE:   "경영진",
  WORKER_CORE: "코어 작업자",
  WORKER_TANK: "탱크 작업자",
  WORKER_ASM:  "조립 작업자",
}

// ── Component ─────────────────────────────────────────────────────────────────
export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = (session?.user as { role?: string })?.role ?? ""
  const userName = session?.user?.name ?? "User"
  const initials = userName.slice(0, 1).toUpperCase()

  return (
    <aside
      style={{
        width: "var(--sidebar-width)",
        minWidth: "var(--sidebar-width)",
        background: "var(--sidebar-bg)",
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        position: "sticky",
        top: 0,
        flexShrink: 0,
      }}
    >
      {/* Subtle right border */}
      <div style={{
        position: "absolute", top: 0, right: 0, bottom: 0, width: 1,
        background: "linear-gradient(to bottom, transparent, rgba(59,130,246,0.3) 30%, rgba(59,130,246,0.3) 70%, transparent)",
      }} />

      {/* Logo */}
      <div style={{ padding: "22px 20px 20px", borderBottom: "1px solid rgba(51,65,85,0.6)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 32, height: 32,
              background: "linear-gradient(135deg, #3B82F6, #1D4ED8)",
              borderRadius: 8,
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
              boxShadow: "0 0 12px rgba(59,130,246,0.4)",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.2" fill="white"/>
              <rect x="9" y="1.5" width="5.5" height="5.5" rx="1.2" fill="white" opacity="0.5"/>
              <rect x="1.5" y="9" width="5.5" height="5.5" rx="1.2" fill="white" opacity="0.5"/>
              <rect x="9" y="9" width="5.5" height="5.5" rx="1.2" fill="white"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#F1F5F9", letterSpacing: "-0.02em" }}>
              MES 생산계획
            </div>
            <div style={{ fontSize: 10, color: "#475569", marginTop: 1, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Manufacturing Execution
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: "10px 0 8px", overflowY: "auto" }}>
        {NAV_SECTIONS.map((section) => {
          const visible = section.items.filter((item) => item.roles.includes(role))
          if (visible.length === 0) return null
          return (
            <div key={section.label} style={{ marginBottom: 6 }}>
              <div
                style={{
                  padding: "8px 20px 5px",
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  color: "#334155",
                  textTransform: "uppercase",
                }}
              >
                {section.label}
              </div>
              {visible.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "9px 12px",
                      margin: "1px 8px",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: isActive ? 600 : 400,
                      color: isActive ? "#F1F5F9" : "#64748B",
                      background: isActive
                        ? "linear-gradient(90deg, rgba(59,130,246,0.2), rgba(59,130,246,0.08))"
                        : "transparent",
                      textDecoration: "none",
                      transition: "all 0.15s ease",
                      position: "relative",
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.05)"
                        ;(e.currentTarget as HTMLElement).style.color = "#94A3B8"
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        (e.currentTarget as HTMLElement).style.background = "transparent"
                        ;(e.currentTarget as HTMLElement).style.color = "#64748B"
                      }
                    }}
                  >
                    {/* Active indicator bar */}
                    {isActive && (
                      <span style={{
                        position: "absolute", left: 0, top: "50%", transform: "translateY(-50%)",
                        width: 3, height: 18, background: "#3B82F6",
                        borderRadius: "0 2px 2px 0",
                      }} />
                    )}
                    <span style={{
                      color: isActive ? "#3B82F6" : "#475569",
                      flexShrink: 0,
                      transition: "color 0.15s",
                    }}>
                      <item.Icon />
                    </span>
                    {item.label}
                  </Link>
                )
              })}
            </div>
          )
        })}
      </nav>

      {/* User section */}
      <div
        style={{
          padding: "12px 14px",
          borderTop: "1px solid rgba(51,65,85,0.6)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <Avatar>
            <Avatar.Fallback
              style={{
                width: 32, height: 32, borderRadius: "50%",
                background: "linear-gradient(135deg, #3B82F6, #1D4ED8)",
                color: "white", fontSize: 13, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              {initials}
            </Avatar.Fallback>
          </Avatar>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#E2E8F0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {userName}
            </div>
            <div style={{ fontSize: 10, color: "#475569", marginTop: 1 }}>
              {ROLE_LABELS[role] ?? role}
            </div>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          title="로그아웃"
          style={{
            background: "none", border: "none", cursor: "pointer",
            color: "#475569", padding: "5px 6px", borderRadius: 6,
            display: "flex", alignItems: "center",
            flexShrink: 0, transition: "color 0.15s, background 0.15s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.color = "#F87171"
            ;(e.currentTarget as HTMLElement).style.background = "rgba(248,113,113,0.1)"
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.color = "#475569"
            ;(e.currentTarget as HTMLElement).style.background = "none"
          }}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M6 14H3a1.5 1.5 0 01-1.5-1.5v-9A1.5 1.5 0 013 2h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            <path d="M11 11.5l3-3.5-3-3.5M14 8H6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </aside>
  )
}
