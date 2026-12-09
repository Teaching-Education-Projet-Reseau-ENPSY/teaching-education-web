"use client"
import { useActionState } from "react"
import { BadgeCheck, CircleAlert } from "lucide-react"
import { Pastille } from "@/components/commun/statut"
import { Button } from "@/components/ui/button"
import { useTraduction } from "@/i18n/client"
import { changerMotDePasse, envoyerVerification, type EtatMotDePasse, type EtatVerification } from "./actions-profil"
import { ChampMotDePasse } from "./champ-mot-de-passe"

/** État de vérification de l'adresse, avec renvoi du lien si elle n'est pas vérifiée. */
export function StatutEmail({ verifie }: { verifie: boolean }) {
  const { t } = useTraduction()
  const p = t.comptes.profil
  const [etat, action, enCours] = useActionState<EtatVerification>(() => envoyerVerification(), undefined)
  if (verifie) return <Pastille ton="kola" icone={BadgeCheck}>{p.emailVerifie}</Pastille>
  return (
    <div className="space-y-2">
      <Pastille ton="ochre" icone={CircleAlert}>{p.emailNonVerifie}</Pastille>
      <p className="text-sm text-ink-2">{p.aideNonVerifie}</p>
      <form action={action}>
        <Button type="submit" variant="outline" size="sm" disabled={enCours || etat?.statut === "envoye"}>{p.envoyerVerification}</Button>
      </form>
      {etat?.statut && (
        <p role="status" className={etat.statut === "envoye" ? "text-sm text-kola" : "text-sm text-hibiscus"}>
          {etat.statut === "envoye" ? p.verificationEnvoyee : p.erreurs.indisponible}
        </p>
      )}
    </div>
  )
}

/** Changement du mot de passe de l'utilisateur connecté (mot de passe actuel exigé). */
export function FormulaireMotDePasse() {
  const { t } = useTraduction()
  const p = t.comptes.profil
  const [etat, action, enCours] = useActionState<EtatMotDePasse, FormData>(changerMotDePasse, undefined)
  const erreur = etat?.statut && etat.statut !== "fait" ? p.erreurs[etat.statut] : null
  return (
    // key : après un succès, le formulaire est vidé.
    <form key={etat?.statut === "fait" ? "fait" : "saisie"} action={action} className="max-w-md space-y-4" noValidate>
      <ChampMotDePasse nom="motDePasseActuel" libelle={p.motDePasseActuel} invalide={etat?.statut === "actuelIncorrect"} />
      <ChampMotDePasse libelle={p.nouveauMotDePasse} autoComplete="new-password" aide={t.comptes.inscription.aideMotDePasse}
        invalide={etat?.statut === "motDePasseCourt" || etat?.statut === "refuse" || etat?.statut === "identique"} />
      <ChampMotDePasse nom="confirmation" libelle={p.confirmation} autoComplete="new-password" invalide={etat?.statut === "confirmationDifferente"} />
      {erreur && <p role="alert" className="text-sm text-hibiscus">{erreur}</p>}
      {etat?.statut === "fait" && <p role="status" className="text-sm text-kola">{p.motDePasseChange}</p>}
      <Button type="submit" disabled={enCours}>{enCours ? p.enregistrementEnCours : p.enregistrer}</Button>
    </form>
  )
}
