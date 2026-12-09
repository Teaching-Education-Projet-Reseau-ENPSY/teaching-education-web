import { cn } from "@/lib/utils"

/**
 * Fond des bandeaux marine : une vague bleu vif et un coin jaune.
 * Purement décoratif ; le texte posé dessus reste sur le marine (contraste 11:1).
 */
export function Vagues({ className, sens = "droite" }: { className?: string; sens?: "droite" | "gauche" }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", sens === "gauche" && "-scale-x-100", className)}>
      <path className="fill-band-wave"
        d="M1440 0H1040c-40 120-30 230 20 330 60 120 40 210-60 310h440z" />
      <path className="fill-band-wave" opacity="0.55"
        d="M1440 0H980c-70 110-80 220-30 330 50 110 20 210-70 310h560z" />
      <path className="fill-saffron"
        d="M1440 470c-120 20-230 80-300 170h300z" />
    </svg>
  )
}

/** Surtitre : petite pastille jaune et libellé espacé, au-dessus d'un titre de section. */
export function Surtitre({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2.5 font-heading text-xs font-semibold uppercase tracking-[0.18em]", className)}>
      <span className="size-2 rounded-full bg-saffron" aria-hidden />
      {children}
    </p>
  )
}
