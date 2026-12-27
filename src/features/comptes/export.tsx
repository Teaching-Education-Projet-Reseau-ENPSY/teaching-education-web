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
 * Tant qu'une archive est en préparation, le profil se recharge toutes les quelques secondes pour
 * afficher le lien dès qu'elle est prête (la production prend quelques instants).
 */
export function ActualisationExport({ intervalleMs = 3000 }: { intervalleMs?: number }) {
  const router = useRouter()
  useEffect(() => {
    const minuteur = window.setInterval(() => router.refresh(), intervalleMs)
    return () => window.clearInterval(minuteur)
  }, [router, intervalleMs])
  return null
}
