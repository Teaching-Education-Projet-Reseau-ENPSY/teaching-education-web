"use client"
import { useActionState, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"
import { ajouterRessource, publier, supprimer, type EtatAction, type EtatAjout } from "./actions-formateur"
import type { Ressource, TypeRessource } from "./api-campus"

const TYPES: TypeRessource[] = ["FICHE_DE_COURS", "TD", "QUIZ"]
const champ = "h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30"

/**
 * « Ajouter une ressource » (campus.yaml, CreerRessourceRequete). La ressource est créée en
 * brouillon ; le formulaire se vide après un ajout réussi et garde la saisie en cas d'erreur.
 */
export function FormulaireRessource({ classeId }: { classeId: string }) {
  const { t } = useTraduction()
  const f = t.campus.formateur
  const a = f.ajout
  const [etat, action, enCours] = useActionState<EtatAjout, FormData>(ajouterRessource.bind(null, classeId), undefined)
  const [saisie, setSaisie] = useState({ titre: "", type: "", echeance: "" })
  const erreur = (c: "titre" | "type" | "echeance") => etat?.erreurs?.includes(c) ? true : undefined

  return (
    <form
      action={formulaire => {
        setSaisie({ titre: String(formulaire.get("titre") ?? ""), type: String(formulaire.get("type") ?? ""), echeance: String(formulaire.get("echeance") ?? "") })
        action(formulaire)
      }}
      className="space-y-4" noValidate aria-labelledby="titre-ajout"
    >
      <h2 id="titre-ajout" className="font-heading text-lg font-semibold">{a.titre}</h2>
      {/* key : après un ajout réussi, les champs repartent vides ; après une erreur, la saisie reste. */}
      <div key={etat?.ajoutee ? `ok-${etat.ajoutee}` : "saisie"} className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <label className="block space-y-1 text-sm font-semibold">
          {a.champTitre}
          <Input name="titre" required maxLength={255} className="h-11" defaultValue={etat?.ajoutee ? "" : saisie.titre} aria-invalid={erreur("titre")} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {a.champType}
          <select name="type" required className={champ} defaultValue={etat?.ajoutee ? "" : saisie.type} aria-invalid={erreur("type")}>
            <option value="" disabled>{a.choisirType}</option>
            {TYPES.map(type => <option key={type} value={type}>{t.campus.types[type]}</option>)}
          </select>
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {a.champEcheance}
          <Input type="date" name="echeance" className="h-11" defaultValue={etat?.ajoutee ? "" : saisie.echeance} aria-invalid={erreur("echeance")} aria-describedby="aide-echeance" />
          <span id="aide-echeance" className="block text-xs font-normal text-ink-2">{a.aideEcheance}</span>
        </label>
      </div>
      <p className="text-xs text-ink-2">{a.fichier}</p>
      {etat?.erreurs && etat.erreurs.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-hibiscus">
          {etat.erreurs.map(e => <li key={e}>{a.erreurs[e]}</li>)}
        </ul>
      )}
      {etat?.refus && <p role="alert" className="text-sm text-hibiscus">{f.refus[etat.refus]}</p>}
      {etat?.ajoutee && <p role="status" className="text-sm text-kola">{a.ajoutee(etat.ajoutee)}</p>}
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? a.enCours : a.bouton}</Button>
    </form>
  )
}

/** Publier (brouillon seulement) et supprimer, avec une confirmation avant la suppression. */
export function ActionsRessource({ classeId, ressource }: { classeId: string; ressource: Ressource }) {
  const { t } = useTraduction()
  const f = t.campus.formateur
  const [etatPub, actionPub, publication] = useActionState<EtatAction>(publier.bind(null, classeId, ressource.id), undefined)
  const [etatSup, actionSup, suppression] = useActionState<EtatAction>(supprimer.bind(null, classeId, ressource.id), undefined)
  const [confirmer, setConfirmer] = useState(false)
  const refus = etatPub?.refus ?? etatSup?.refus

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      {confirmer ? (
        <div role="group" aria-label={f.questionSuppression(ressource.titre)} className="flex flex-col gap-2 sm:items-end">
          <p className="text-sm">{f.questionSuppression(ressource.titre)}</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmer(false)} disabled={suppression}>{f.annuler}</Button>
            <form action={actionSup}>
              <Button type="submit" variant="destructive" disabled={suppression}>{suppression ? f.suppressionEnCours : f.confirmerSuppression}</Button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          {ressource.etat === "BROUILLON" && (
            <form action={actionPub}>
              <Button type="submit" disabled={publication}>{publication ? f.publication : f.publier}</Button>
            </form>
          )}
          <Button type="button" variant="outline" onClick={() => setConfirmer(true)}>{f.supprimer}</Button>
        </div>
      )}
      {refus && <p role="alert" className="text-sm text-hibiscus">{f.refus[refus]}</p>}
    </div>
  )
}
