"use client"
import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

/**
 * Dévoilement au défilement : l'élément est flou quand il entre par le bas de l'écran
 * et devient net à mesure qu'il monte. Le flou revient si l'on remonte la page.
 *
 * - La progression (0 à 1) est écrite dans la variable CSS --devoile ; le rendu est en CSS
 *   (classe .devoilement de globals.css).
 * - Aucune variation d'opacité : le texte garde son contraste, même en cours de dévoilement.
 * - Mouvement réduit demandé par le système : l'élément est net d'emblée.
 * - Un élément qui reçoit le focus clavier est toujours net (:focus-within).
 */
export function Devoilement({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let image = 0
    const mettreAJour = () => {
      image = 0
      const haut = el.getBoundingClientRect().top
      const ecran = window.innerHeight
      // 0 quand le haut de la carte touche le bas de l'écran, 1 quand il atteint 55 % de sa hauteur.
      const p = Math.min(1, Math.max(0, (ecran - haut) / (ecran * 0.45)))
      el.style.setProperty("--devoile", p.toFixed(3))
    }
    const demander = () => { if (!image) image = requestAnimationFrame(mettreAJour) }

    el.classList.add("devoilement-actif")
    mettreAJour()
    window.addEventListener("scroll", demander, { passive: true })
    window.addEventListener("resize", demander)
    return () => {
      window.removeEventListener("scroll", demander)
      window.removeEventListener("resize", demander)
      cancelAnimationFrame(image)
    }
  }, [])

  return <div ref={ref} className={cn("devoilement h-full", className)}>{children}</div>
}
