import Link from "next/link"
import { cn } from "@/lib/utils"

/** Marque : deux blocs décalés (le campus et le marché) qui forment une marche. */
export function Logo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5 rounded-md", className)} aria-label="Teaching/Education, accueil">
      <svg viewBox="0 0 28 28" className="size-7 shrink-0" aria-hidden>
        <rect x="2" y="12" width="12" height="14" rx="2" className={inverse ? "fill-white" : "fill-indigo"} />
        <rect x="14" y="2" width="12" height="24" rx="2" className="fill-saffron" />
      </svg>
      <span className={cn("font-heading text-[1.05rem] font-semibold leading-none tracking-tight", inverse ? "text-white" : "text-ink")}>
        Teaching<span className="opacity-60">/</span>Education
      </span>
    </Link>
  )
}
