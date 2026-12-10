"use client"
import { ThemeProvider as NextThemes, useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"
import { useEffect, useState } from "react"
import { useTraduction } from "@/i18n/client"
import { cn } from "@/lib/utils"

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <NextThemes attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>{children}</NextThemes>
}

export function BasculeTheme({ className }: { className?: string }) {
  const { t } = useTraduction()
  const { resolvedTheme, setTheme } = useTheme()
  const [pret, setPret] = useState(false)
  // next-themes ne connaît le thème qu'après le montage : on évite un décalage d'hydratation.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPret(true), [])
  const sombre = pret && resolvedTheme === "dark"
  return (
    <button
      type="button"
      onClick={() => setTheme(sombre ? "light" : "dark")}
      className={cn("inline-flex size-10 items-center justify-center rounded-[var(--radius)] hover:bg-ink/5", className)}
      aria-label={sombre ? t.commun.modeClair : t.commun.modeSombre}
    >
      {sombre ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  )
}
