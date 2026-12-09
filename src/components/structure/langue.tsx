"use client"
import { langues } from "@/i18n/config"
import { useTraduction } from "@/i18n/client"
import { cn } from "@/lib/utils"

/** Bascule français / anglais (RNF-09). Le choix est gardé dans un cookie. */
export function BasculeLangue({ className }: { className?: string }) {
  const { t, langue, changerLangue } = useTraduction()
  const autre = langues.find(l => l !== langue) ?? "fr"
  return (
    <button
      type="button"
      onClick={() => changerLangue(autre)}
      className={cn("inline-flex h-10 min-w-10 items-center justify-center rounded-[var(--radius)] px-2 font-heading text-sm font-semibold uppercase hover:bg-ink/5", className)}
      aria-label={`${t.commun.changerLangue} (${autre === "en" ? "English" : "Français"})`}
      lang={autre}
    >
      {autre}
    </button>
  )
}
