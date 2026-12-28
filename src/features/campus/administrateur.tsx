"use client"
import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"
import { ajouter, archiver, creer, retirer, type EtatClasse, type EtatMembre, type EtatSimple } from "./actions-administrateur"
import type { Programme } from "./api-campus"
import { AvecConfirmation, champ, useSaisie } from "./formulaires"
import { ROLES_MEMBRE } from "./regles"



/** « Créer une classe » (CreerClasseRequete). Réussite : la page de la nouvelle classe s'ouvre. */
export function FormulaireClasse({ programmes }: { programmes: readonly Programme[] }) {
  const { t } = useTraduction()
  const a = t.campus.administrateur
  const c = a.creation
  const [etat, action, enCours] = useActionState<EtatClasse, FormData>(creer, undefined)
  const [saisie, retenir] = useSaisie(["nom", "anneeAcademique", "programmeId"] as const)
  const publies = programmes.filter(p => p.etat === "PUBLIE")
  const erreur = (n: "nom" | "anneeAcademique" | "programmeId") => etat?.erreurs?.includes(n) ? true : undefined

  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-labelledby="titre-creation">
      <h2 id="titre-creation" className="font-heading text-lg font-semibold">{c.titre}</h2>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_2fr]">
        <label className="block space-y-1 text-sm font-semibold">
          {c.champNom}
          <Input name="nom" required maxLength={255} className="h-11" defaultValue={saisie.nom} aria-invalid={erreur("nom")} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {c.champAnnee}
          <Input name="anneeAcademique" required maxLength={50} className="h-11" defaultValue={saisie.anneeAcademique} aria-invalid={erreur("anneeAcademique")} aria-describedby="aide-annee" />
          <span id="aide-annee" className="block text-xs font-normal text-ink-2">{c.aideAnnee}</span>
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {c.champProgramme}
          <select name="programmeId" className={champ} defaultValue={saisie.programmeId ?? ""} aria-invalid={erreur("programmeId")} aria-describedby="aide-programme">
            <option value="">{c.sansProgramme}</option>
            {publies.map(p => <option key={p.id} value={p.id}>{p.intitule} ({p.annee})</option>)}
          </select>
          <span id="aide-programme" className="block text-xs font-normal text-ink-2">{c.aideProgramme}</span>
        </label>
      </div>
      {etat?.erreurs && etat.erreurs.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-hibiscus">{etat.erreurs.map(e => <li key={e}>{c.erreurs[e]}</li>)}</ul>
      )}
      {etat?.refus && <p role="alert" className="text-sm text-hibiscus">{a.refus[etat.refus]}</p>}
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? c.enCours : c.bouton}</Button>
    </form>
  )
}


export function BoutonArchiver({ classeId }: { classeId: string }) {
  const { t } = useTraduction()
  const a = t.campus.administrateur
  const [etat, action, enCours] = useActionState<EtatSimple>(archiver.bind(null, classeId), undefined)
  return (
    <AvecConfirmation libelle={a.archiver} question={a.questionArchivage} confirmer={a.confirmerArchivage}
      enCoursLibelle={a.archivageEnCours} action={action} enCours={enCours} refus={etat?.refus && a.refus[etat.refus]} />
  )
}

export function BoutonRetirer({ classeId, membreId, utilisateurId }: { classeId: string; membreId: string; utilisateurId: string }) {
  const { t } = useTraduction()
  const a = t.campus.administrateur
  const [etat, action, enCours] = useActionState<EtatSimple>(retirer.bind(null, classeId, membreId), undefined)
  return (
    <AvecConfirmation libelle={a.retirer} question={a.questionRetrait(utilisateurId)} confirmer={a.confirmerRetrait}
      enCoursLibelle={a.retraitEnCours} action={action} enCours={enCours} refus={etat?.refus && a.refus[etat.refus]} />
  )
}

/** « Ajouter un membre » (AjouterMembreRequete) : identifiant du compte et rôle dans la classe. */
export function FormulaireMembre({ classeId }: { classeId: string }) {
  const { t } = useTraduction()
  const a = t.campus.administrateur
  const m = a.ajout
  const [etat, action, enCours] = useActionState<EtatMembre, FormData>(ajouter.bind(null, classeId), undefined)
  const [saisie, retenir] = useSaisie(["utilisateurId", "role"] as const)
  const vider = Boolean(etat?.ajoute)
  const erreur = (n: "utilisateurId" | "role") => etat?.erreurs?.includes(n) ? true : undefined

  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-labelledby="titre-ajout-membre">
      <h2 id="titre-ajout-membre" className="font-heading text-lg font-semibold">{m.titre}</h2>
      <div key={vider ? `ok-${etat?.ajoute}` : "saisie"} className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label className="block space-y-1 text-sm font-semibold">
          {m.champIdentifiant}
          <Input name="utilisateurId" required maxLength={64} autoComplete="off" spellCheck={false} className="h-11"
            defaultValue={vider ? "" : saisie.utilisateurId} aria-invalid={erreur("utilisateurId")} aria-describedby="aide-identifiant" />
          <span id="aide-identifiant" className="block text-xs font-normal text-ink-2">{m.aideIdentifiant}</span>
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {m.champRole}
          <select name="role" required className={champ} defaultValue={vider ? "" : saisie.role ?? ""} aria-invalid={erreur("role")}>
            <option value="" disabled>{m.choisirRole}</option>
            {ROLES_MEMBRE.map(r => <option key={r} value={r}>{a.roles[r]}</option>)}
          </select>
        </label>
      </div>
      {etat?.erreurs && etat.erreurs.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-hibiscus">{etat.erreurs.map(e => <li key={e}>{m.erreurs[e]}</li>)}</ul>
      )}
      {etat?.refus && <p role="alert" className="text-sm text-hibiscus">{a.refus[etat.refus]}</p>}
      {etat?.ajoute && <p role="status" className="text-sm text-kola">{m.ajoute(etat.ajoute)}</p>}
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? m.enCours : m.bouton}</Button>
    </form>
  )
}
