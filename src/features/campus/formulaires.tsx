"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useTraduction } from "@/i18n/client"

/** Pièces communes aux formulaires du campus (administrateur, programmes). */

export const champ = "h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30"

/** Garde la saisie après une erreur (React vide le formulaire à la fin de chaque action). */
export function useSaisie<K extends string>(noms: readonly K[]) {
  const [saisie, setSaisie] = useState<Partial<Record<K, string>>>({})
  const retenir = (f: FormData) => setSaisie(Object.fromEntries(noms.map(n => [n, String(f.get(n) ?? "")])) as Record<K, string>)
  return [saisie, retenir] as const
}

/** Bouton à deux temps : l'action ne part qu'après « Confirmer » ; « Annuler » revient en arrière. */
export function AvecConfirmation({ libelle, question, confirmer, enCoursLibelle, action, enCours, refus, variante = "outline", icone: Icone }: {
  libelle: string; question: string; confirmer: string; enCoursLibelle: string
  action: () => void; enCours: boolean; refus?: string; variante?: "default" | "outline" | "destructive"
  /** Bouton réduit à une icône ; `libelle` devient son nom accessible. */
  icone?: React.ElementType
}) {
  const { t } = useTraduction()
  const [ouvert, setOuvert] = useState(false)
  return (
    <div className="flex flex-col gap-2 sm:items-end">
      {ouvert ? (
        <div role="group" aria-label={question} className="flex flex-col gap-2 sm:items-end">
          <p className="text-sm">{question}</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setOuvert(false)} disabled={enCours}>{t.campus.administrateur.annuler}</Button>
            <form action={action}>
              <Button type="submit" variant="destructive" disabled={enCours}>{enCours ? enCoursLibelle : confirmer}</Button>
            </form>
          </div>
        </div>
      ) : (
        Icone
          ? <Button type="button" variant="ghost" size="icon-lg" aria-label={libelle} onClick={() => setOuvert(true)}><Icone aria-hidden /></Button>
          : <Button type="button" variant={variante} onClick={() => setOuvert(true)}>{libelle}</Button>
      )}
      {refus && <p role="alert" className="text-sm text-hibiscus">{refus}</p>}
    </div>
  )
}
