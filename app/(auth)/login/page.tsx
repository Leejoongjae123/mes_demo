"use client"
import { signIn } from "next-auth/react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@heroui/react"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    const result = await signIn("credentials", { email, password, redirect: false })
    setLoading(false)
    if (result?.error) {
      setError("이메일 또는 비밀번호가 올바르지 않습니다.")
    } else {
      router.push("/dashboard")
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Background grid pattern */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: `
          linear-gradient(rgba(59,130,246,0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(59,130,246,0.05) 1px, transparent 1px)
        `,
        backgroundSize: "40px 40px",
      }} />
      {/* Glow orbs */}
      <div style={{
        position: "absolute", top: "20%", left: "30%",
        width: 400, height: 400, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "absolute", bottom: "20%", right: "25%",
        width: 300, height: 300, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      <div style={{ width: 380, position: "relative", zIndex: 1 }}>
        {/* Logo area */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{
            width: 52, height: 52,
            background: "linear-gradient(135deg, #3B82F6, #1D4ED8)",
            borderRadius: 14,
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 18px",
            boxShadow: "0 0 24px rgba(59,130,246,0.4), 0 0 48px rgba(59,130,246,0.15)",
          }}>
            <svg width="26" height="26" viewBox="0 0 22 22" fill="none">
              <rect x="2" y="2" width="8" height="8" rx="1.5" fill="white"/>
              <rect x="12" y="2" width="8" height="8" rx="1.5" fill="white" opacity="0.55"/>
              <rect x="2" y="12" width="8" height="8" rx="1.5" fill="white" opacity="0.55"/>
              <rect x="12" y="12" width="8" height="8" rx="1.5" fill="white"/>
            </svg>
          </div>
          <h1 style={{
            fontSize: 22, fontWeight: 800, color: "#F1F5F9",
            letterSpacing: "-0.04em", marginBottom: 6,
          }}>
            MES 생산계획
          </h1>
          <p style={{ fontSize: 13, color: "#475569", letterSpacing: "0.04em" }}>
            Manufacturing Execution System
          </p>
        </div>

        {/* Card */}
        <form
          onSubmit={handleSubmit}
          style={{
            background: "rgba(30, 41, 59, 0.8)",
            border: "1px solid rgba(51,65,85,0.8)",
            borderRadius: 16,
            padding: "28px 28px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 16,
            backdropFilter: "blur(12px)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.4), 0 1px 0 rgba(255,255,255,0.05) inset",
          }}
        >
          {error && (
            <div style={{
              background: "rgba(239,68,68,0.12)",
              border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: 8,
              padding: "10px 14px",
              fontSize: 12,
              color: "#FCA5A5",
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="6.5" stroke="#FCA5A5" strokeWidth="1.3"/>
                <path d="M8 5v3.5M8 11v.5" stroke="#FCA5A5" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
              {error}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#94A3B8", letterSpacing: "0.02em" }}>이메일</label>
            <input
              type="email"
              placeholder="admin@demo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "1px solid rgba(51,65,85,0.8)",
                borderRadius: 8,
                fontSize: 14,
                color: "#E2E8F0",
                background: "rgba(15,23,42,0.6)",
                outline: "none",
                transition: "border-color 0.15s, box-shadow 0.15s",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "#3B82F6"
                e.currentTarget.style.boxShadow = "0 0 0 3px rgba(59,130,246,0.15)"
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "rgba(51,65,85,0.8)"
                e.currentTarget.style.boxShadow = "none"
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#94A3B8", letterSpacing: "0.02em" }}>비밀번호</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "1px solid rgba(51,65,85,0.8)",
                borderRadius: 8,
                fontSize: 14,
                color: "#E2E8F0",
                background: "rgba(15,23,42,0.6)",
                outline: "none",
                transition: "border-color 0.15s, box-shadow 0.15s",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "#3B82F6"
                e.currentTarget.style.boxShadow = "0 0 0 3px rgba(59,130,246,0.15)"
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "rgba(51,65,85,0.8)"
                e.currentTarget.style.boxShadow = "none"
              }}
            />
          </div>

          <Button
            type="submit"
            isDisabled={loading}
            className="w-full mt-1"
            style={{
              width: "100%",
              padding: "11px",
              background: loading
                ? "rgba(59,130,246,0.4)"
                : "linear-gradient(135deg, #3B82F6, #1D4ED8)",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: loading ? "none" : "0 4px 14px rgba(59,130,246,0.35)",
              transition: "all 0.2s",
              letterSpacing: "-0.01em",
            }}
            onMouseEnter={(e) => {
              if (!loading) (e.currentTarget as HTMLElement).style.boxShadow = "0 6px 20px rgba(59,130,246,0.45)"
            }}
            onMouseLeave={(e) => {
              if (!loading) (e.currentTarget as HTMLElement).style.boxShadow = "0 4px 14px rgba(59,130,246,0.35)"
            }}
          >
            {loading ? "로그인 중..." : "로그인"}
          </Button>
        </form>

        <p style={{ textAlign: "center", fontSize: 11, color: "#334155", marginTop: 20 }}>
          demo password: <span style={{ color: "#475569", fontFamily: "monospace" }}>demo1234</span>
        </p>
      </div>
    </div>
  )
}
