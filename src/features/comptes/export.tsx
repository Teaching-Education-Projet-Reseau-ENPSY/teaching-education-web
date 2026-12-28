"use client"
import { useActionState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useTraduction } from "@/i18n/client"
import { demanderExportDonnees, type EtatExport } from "./actions-export"

/** Bouton « Exporter mes données » (CU02, étapes 3-4). */
export function FormulaireExport() {
  const { t } = useTraduction()
  const e = t.comptes.export
  const [etat, action, enCours] = useActionState<EtatExport, FormData>(demanderExportDonnees, undefined)
  return (
    <form action={action} className="space-y-3">
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? e.enCours : e.bouton}</Button>
      {etat?.demande && <p role="status" className="text-sm text-kola">{e.demande}</p>}
      {etat?.erreur && <p role="alert" className="text-sm text-hibiscus">{e.erreurs[etat.erreur]}</p>}
    </form>
  )
}

/**
 * Tant qu'une archive est en préparation, le profil se recharge pour afficher le lien dès qu'elle
 * est prête. Rafraîchissement limité : intervalle qui s'allonge (×1,5, jusqu'à 30 s), en pause
 * quand l'onglet est caché, et arrêt au bout de 10 minutes (un rechargement de la page relance).
 */
export function ActualisationExport({ intervalleMs = 3000, maximumMs = 30_000, dureeMaxMs = 10 * 60_000 }: { intervalleMs?: number; maximumMs?: number; dureeMaxMs?: number }) {
  const router = useRouter()
  useEffect(() => {
    const debut = Date.now()
    let delai = intervalleMs
    let minuteur: number | undefined
    const planifier = () => {
      if (Date.now() - debut >= dureeMaxMs) return
      minuteur = window.setTimeout(() => {
        if (document.visibilityState === "visible") router.refresh()
        delai = Math.min(delai * 1.5, maximumMs)
        planifier()
      }, delai)
    }
    // Retour sur l'onglet : actualisation immédiate, puis reprise au rythme de départ.
    const auRetour = () => {
      if (document.visibilityState !== "visible" || Date.now() - debut >= dureeMaxMs) return
      window.clearTimeout(minuteur)
      router.refresh()
      delai = intervalleMs
      planifier()
    }
    planifier()
    document.addEventListener("visibilitychange", auRetour)
    return () => {
      window.clearTimeout(minuteur)
      document.removeEventListener("visibilitychange", auRetour)
    }
  }, [router, intervalleMs, maximumMs, dureeMaxMs])
  return null
}
