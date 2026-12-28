"use client"
import { useEffect } from "react"
import { LoaderCircle } from "lucide-react"
import { useTraduction } from "@/i18n/client"

/**
 * Lance une VRAIE navigation (location.replace) vers la route qui ferme la session : une
 * navigation douce de Next ne suivrait pas sa redirection vers le portail YowAuth. Le lien sert
 * si JavaScript est coupé ; replace évite de revenir ici avec « Précédent ».
 */
export function RedirectionFermeture({ cible }: { cible: string }) {
  const { t } = useTraduction()
  useEffect(() => { window.location.replace(cible) }, [cible])
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-20 text-center" role="status">
      <LoaderCircle className="size-8 animate-spin text-indigo motion-reduce:animate-none" aria-hidden />
      <h1 className="font-heading text-lg font-semibold">{t.comptes.fermeture.enCours}</h1>
      <a href={cible} className="text-sm font-semibold text-indigo underline-offset-4 hover:underline">{t.comptes.fermeture.continuer}</a>
    </div>
  )
}
