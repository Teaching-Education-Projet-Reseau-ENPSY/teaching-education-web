import { useId } from "react"
import { cn } from "@/lib/utils"

/**
 * Motif inspiré du ndop, tissu indigo réservé des Grassfields : losanges, cercles
 * et lignes brisées en réserve. Signature du campus privé et des documents
 * délivrés ; jamais utilisé sur le marché public.
 */
export function MotifNdop({ className, opacite = 0.22 }: { className?: string; opacite?: number }) {
  const id = useId()
  return (
    <svg aria-hidden className={cn("pointer-events-none", className)} width="100%" height="100%">
      <defs>
        <pattern id={id} width="48" height="48" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1.6" opacity={opacite}>
            <path d="M24 6 L34 16 L24 26 L14 16 Z" />
            <path d="M24 11 L29 16 L24 21 L19 16 Z" />
            <circle cx="0" cy="40" r="5" />
            <circle cx="48" cy="40" r="5" />
            <path d="M0 32 L6 28 L12 32 L18 28 L24 32 L30 28 L36 32 L42 28 L48 32" />
            <path d="M8 46 h4 M20 46 h8 M36 46 h4" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}
