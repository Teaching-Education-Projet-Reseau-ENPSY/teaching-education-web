"use client"
import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"
import { demanderSuppression, type EtatSuppression } from "./actions-suppression"

/**
 * Formulaire « Supprimer mon compte » (CU02, 3a). La confirmation se fait en saisissant le mot
 * demandé : rien n'est envoyé sans elle (3b, abandon).
 */
export function FormulaireSuppression({ motConfirmation }: { motConfirmation: string }) {
  const { t } = useTraduction()
  const s = t.comptes.suppression
  const [etat, action, enCours] = useActionState<EtatSuppression, FormData>(demanderSuppression, undefined)
  return (
    <form action={action} className="max-w-md space-y-3" noValidate>
      <label className="block space-y-1 text-sm font-semibold">
        {s.champ(motConfirmation)}
        <Input name="confirmation" autoComplete="off" spellCheck={false} required className="h-11"
          aria-invalid={etat?.erreur === "confirmation" ? true : undefined} aria-describedby="aide-suppression" />
        <span id="aide-suppression" className="block text-sm font-medium text-hibiscus">{s.aide}</span>
      </label>
      {etat?.erreur && <p role="alert" className="text-sm text-hibiscus">{s.erreurs[etat.erreur]}</p>}
      <Button type="submit" variant="destructive" disabled={enCours} className="h-11">
        {enCours ? s.enCours : s.bouton}
      </Button>
    </form>
  )
}
