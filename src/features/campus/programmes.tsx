"use client"
import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"
import {
  changerEtat, creer, inscrireEtudiant, nouvelleMatiere, nouvelleUe, nouvelleVersion, publier,
  type EtatInscrire, type EtatMatiere, type EtatProgramme, type EtatSimpleProgramme, type EtatUe
} from "./actions-programmes"
import type { Inscription, Programme, Ue } from "./api-campus"
import { AvecConfirmation, useSaisie } from "./formulaires"
import { transitionsPermises, type EtatInscriptionCible } from "./regles"

/** Erreurs et confirmation d'un formulaire, communes à tous ceux de cette page. */
function Retours({ erreurs, refus, succes }: { erreurs?: string[]; refus?: string; succes?: string }) {
  return (
    <>
      {erreurs && erreurs.length > 0 && <ul role="alert" className="space-y-1 text-sm text-hibiscus">{erreurs.map(e => <li key={e}>{e}</li>)}</ul>}
      {refus && <p role="alert" className="text-sm text-hibiscus">{refus}</p>}
      {succes && <p role="status" className="text-sm text-kola">{succes}</p>}
    </>
  )
}

/** « Créer un programme » (CreerProgrammeRequete). Réussite : la page du programme s'ouvre. */
export function FormulaireProgramme() {
  const { t } = useTraduction()
  const p = t.campus.programmes
  const c = p.creation
  const [etat, action, enCours] = useActionState<EtatProgramme, FormData>(creer, undefined)
  const [saisie, retenir] = useSaisie(["intitule", "annee"] as const)
  const invalide = (n: "intitule" | "annee") => etat?.erreurs?.includes(n) ? true : undefined
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-labelledby="titre-creation-programme">
      <h2 id="titre-creation-programme" className="font-heading text-lg font-semibold">{c.titre}</h2>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label className="block space-y-1 text-sm font-semibold">
          {c.champIntitule}
          <Input name="intitule" required maxLength={255} className="h-11" defaultValue={saisie.intitule} aria-invalid={invalide("intitule")} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {c.champAnnee}
          <Input name="annee" required maxLength={50} className="h-11" defaultValue={saisie.annee} aria-invalid={invalide("annee")} aria-describedby="aide-annee-programme" />
          <span id="aide-annee-programme" className="block text-xs font-normal text-ink-2">{c.aideAnnee}</span>
        </label>
      </div>
      <Retours erreurs={etat?.erreurs?.map(e => c.erreurs[e])} refus={etat?.refus && t.campus.administrateur.refus[etat.refus]} />
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? c.enCours : c.bouton}</Button>
    </form>
  )
}

/**
 * « Nouvelle version » d'un programme publié (NouvelleVersionRequete). Intitulé et année sont
 * proposés tels quels : on les change seulement si besoin. Réussite : la version s'ouvre en brouillon.
 */
export function FormulaireNouvelleVersion({ programme }: { programme: Programme }) {
  const { t } = useTraduction()
  const v = t.campus.programmes.nouvelleVersion
  const [etat, action, enCours] = useActionState<EtatProgramme, FormData>(nouvelleVersion.bind(null, programme.id), undefined)
  const [saisie, retenir] = useSaisie(["intitule", "annee"] as const)
  const invalide = (n: "intitule" | "annee") => etat?.erreurs?.includes(n) ? true : undefined
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-labelledby="titre-nouvelle-version">
      <h2 id="titre-nouvelle-version" className="font-heading text-lg font-semibold">{v.titre(programme.version + 1)}</h2>
      <p className="text-sm text-ink-2">{v.description}</p>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label className="block space-y-1 text-sm font-semibold">
          {v.champIntitule}
          <Input name="intitule" maxLength={255} className="h-11" defaultValue={saisie.intitule || programme.intitule} aria-invalid={invalide("intitule")} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {v.champAnnee}
          <Input name="annee" maxLength={50} className="h-11" defaultValue={saisie.annee || programme.annee} aria-invalid={invalide("annee")} />
        </label>
      </div>
      <Retours erreurs={etat?.erreurs?.map(e => v.erreurs[e])} refus={etat?.refus && t.campus.administrateur.refus[etat.refus]} />
      <Button type="submit" variant="outline" disabled={enCours} className="h-11">{enCours ? v.enCours : v.bouton}</Button>
    </form>
  )
}

export function BoutonPublierProgramme({ programmeId }: { programmeId: string }) {
  const { t } = useTraduction()
  const p = t.campus.programmes
  const [etat, action, enCours] = useActionState<EtatSimpleProgramme>(publier.bind(null, programmeId), undefined)
  return (
    <AvecConfirmation libelle={p.publier} question={p.questionPublication} confirmer={p.confirmerPublication}
      enCoursLibelle={p.publicationEnCours} action={action} enCours={enCours} refus={etat?.refus && t.campus.administrateur.refus[etat.refus]} />
  )
}

/** « Ajouter une UE » (CreerUeRequete). */
export function FormulaireUe({ programmeId }: { programmeId: string }) {
  const { t } = useTraduction()
  const u = t.campus.programmes.ajoutUe
  const [etat, action, enCours] = useActionState<EtatUe, FormData>(nouvelleUe.bind(null, programmeId), undefined)
  const [saisie, retenir] = useSaisie(["code", "intitule", "credits"] as const)
  const vider = Boolean(etat?.ajoutee)
  const invalide = (n: "code" | "intitule" | "credits") => etat?.erreurs?.includes(n) ? true : undefined
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-labelledby="titre-ajout-ue">
      <h2 id="titre-ajout-ue" className="font-heading text-lg font-semibold">{u.titre}</h2>
      <div key={vider ? `ok-${etat?.ajoutee}` : "saisie"} className="grid gap-4 sm:grid-cols-[1fr_3fr_1fr]">
        <label className="block space-y-1 text-sm font-semibold">
          {u.champCode}
          <Input name="code" required maxLength={50} className="h-11" defaultValue={vider ? "" : saisie.code} aria-invalid={invalide("code")} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {u.champIntitule}
          <Input name="intitule" required maxLength={255} className="h-11" defaultValue={vider ? "" : saisie.intitule} aria-invalid={invalide("intitule")} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {u.champCredits}
          <Input name="credits" type="number" min={1} step={1} inputMode="numeric" required className="h-11" defaultValue={vider ? "" : saisie.credits} aria-invalid={invalide("credits")} />
        </label>
      </div>
      <Retours erreurs={etat?.erreurs?.map(e => u.erreurs[e])} refus={etat?.refus && t.campus.administrateur.refus[etat.refus]} succes={etat?.ajoutee && u.ajoutee(etat.ajoutee)} />
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? u.enCours : u.bouton}</Button>
    </form>
  )
}

/** « Ajouter une matière » à une UE (CreerMatiereRequete). */
export function FormulaireMatiere({ programmeId, ue }: { programmeId: string; ue: Pick<Ue, "id" | "code"> }) {
  const { t } = useTraduction()
  const m = t.campus.programmes.ajoutMatiere
  const [etat, action, enCours] = useActionState<EtatMatiere, FormData>(nouvelleMatiere.bind(null, programmeId, ue.id), undefined)
  const [saisie, retenir] = useSaisie(["intitule", "coefficient", "formateurId"] as const)
  const vider = Boolean(etat?.ajoutee)
  const invalide = (n: "intitule" | "coefficient" | "formateurId") => etat?.erreurs?.includes(n) ? true : undefined
  const id = (n: string) => `${n}-${ue.id}`
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-3 border-t border-line pt-4" noValidate aria-label={m.titre(ue.code)}>
      <p className="text-sm font-semibold">{m.titre(ue.code)}</p>
      <div key={vider ? `ok-${etat?.ajoutee}` : "saisie"} className="grid gap-3 sm:grid-cols-[3fr_1fr_2fr]">
        <label className="block space-y-1 text-sm font-semibold">
          {m.champIntitule}
          <Input name="intitule" required maxLength={255} className="h-10" defaultValue={vider ? "" : saisie.intitule} aria-invalid={invalide("intitule")} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {m.champCoefficient}
          <Input name="coefficient" inputMode="decimal" required className="h-10" defaultValue={vider ? "" : saisie.coefficient} aria-invalid={invalide("coefficient")} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {m.champFormateur}
          <Input name="formateurId" maxLength={64} autoComplete="off" spellCheck={false} className="h-10" defaultValue={vider ? "" : saisie.formateurId}
            aria-invalid={invalide("formateurId")} aria-describedby={id("aide-formateur")} />
          <span id={id("aide-formateur")} className="block text-xs font-normal text-ink-2">{m.aideFormateur}</span>
        </label>
      </div>
      <Retours erreurs={etat?.erreurs?.map(e => m.erreurs[e])} refus={etat?.refus && t.campus.administrateur.refus[etat.refus]} succes={etat?.ajoutee && m.ajoutee(etat.ajoutee)} />
      <Button type="submit" variant="outline" disabled={enCours}>{enCours ? m.enCours : m.bouton}</Button>
    </form>
  )
}

/** « Inscrire un étudiant » (InscrireEtudiantRequete), programme publié seulement. */
export function FormulaireInscription({ programmeId }: { programmeId: string }) {
  const { t } = useTraduction()
  const i = t.campus.programmes.inscription
  const [etat, action, enCours] = useActionState<EtatInscrire, FormData>(inscrireEtudiant.bind(null, programmeId), undefined)
  const [saisie, retenir] = useSaisie(["etudiantId"] as const)
  const vider = Boolean(etat?.inscrit)
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-labelledby="titre-inscription">
      <h2 id="titre-inscription" className="font-heading text-lg font-semibold">{i.titre}</h2>
      <label key={vider ? `ok-${etat?.inscrit}` : "saisie"} className="block max-w-md space-y-1 text-sm font-semibold">
        {i.champEtudiant}
        <Input name="etudiantId" required maxLength={64} autoComplete="off" spellCheck={false} className="h-11"
          defaultValue={vider ? "" : saisie.etudiantId} aria-invalid={etat?.erreur ? true : undefined} aria-describedby="aide-inscription" />
        <span id="aide-inscription" className="block text-xs font-normal text-ink-2">{i.aide}</span>
      </label>
      <Retours erreurs={etat?.erreur ? [i.erreur] : undefined} refus={etat?.refus && t.campus.administrateur.refus[etat.refus]} succes={etat?.inscrit && i.inscrit(etat.inscrit)} />
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? i.enCours : i.bouton}</Button>
    </form>
  )
}

/** Suspendre, réactiver, annuler (définitif, donc confirmé) selon les transitions permises. */
export function ActionsInscription({ programmeId, inscription }: { programmeId: string; inscription: Pick<Inscription, "id" | "etudiantId" | "etat"> }) {
  const cibles = transitionsPermises(inscription.etat)
  if (cibles.length === 0) return null
  return (
    <div className="flex flex-wrap items-start gap-2 sm:justify-end">
      {cibles.map(cible => <ActionEtat key={cible} programmeId={programmeId} inscription={inscription} cible={cible} />)}
    </div>
  )
}

function ActionEtat({ programmeId, inscription, cible }: { programmeId: string; inscription: Pick<Inscription, "id" | "etudiantId">; cible: EtatInscriptionCible }) {
  const { t } = useTraduction()
  const p = t.campus.programmes
  const [etat, action, enCours] = useActionState<EtatSimpleProgramme>(changerEtat.bind(null, programmeId, inscription.id, cible), undefined)
  const refus = etat?.refus && t.campus.administrateur.refus[etat.refus]
  if (cible === "ANNULEE") {
    return (
      <AvecConfirmation libelle={p.actionsInscription.ANNULEE} question={p.questionAnnulation(inscription.etudiantId)} confirmer={p.confirmerAnnulation}
        enCoursLibelle={p.enCours} action={action} enCours={enCours} refus={refus} />
    )
  }
  return (
    <form action={action} className="flex flex-col gap-1">
      <Button type="submit" variant="outline" disabled={enCours}>{enCours ? p.enCours : p.actionsInscription[cible]}</Button>
      {refus && <p role="alert" className="text-sm text-hibiscus">{refus}</p>}
    </form>
  )
}
