import type { Metadata } from "next"
import "./globals.css"
import { SessionProvider } from "next-auth/react"
import { Sidebar } from "@/components/ui/Sidebar"
import { auth } from "@/lib/auth"

export const metadata: Metadata = {
  title: "MES 생산계획 시스템",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()

  return (
    <html lang="ko">
      <body>
        <SessionProvider session={session}>
          <div className="flex">
            {session && <Sidebar />}
            <main className="flex-1 bg-gray-50 min-h-screen">{children}</main>
          </div>
        </SessionProvider>
      </body>
    </html>
  )
}
