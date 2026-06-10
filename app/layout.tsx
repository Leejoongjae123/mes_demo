import type { Metadata } from "next"
import "./globals.css"
import { Sidebar } from "@/components/ui/Sidebar"

export const metadata: Metadata = {
  title: "MES 생산계획 시스템",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <div style={{ display: "flex", minHeight: "100vh" }}>
          <Sidebar />
          <main style={{ flex: 1, minWidth: 0, background: "var(--bg)" }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
