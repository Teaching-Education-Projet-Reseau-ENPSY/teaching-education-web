"use client"
import { useActionState } from "react"
import Link from "next/link"
import { CircleCheck, MailCheck, UserRound } from "lucide-react"
import { Panneau } from "@/components/commun/elements"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"
import { demanderReinitialisation, reinitialiser, type EtatOubli, type EtatReinitialisation } from "./actions-inscription"
import { ChampMotDePasse } from "./champ-mot-de-passe"

/** Mot de passe oublié (CU53, 3a) : identifiant, puis choix du compte s'il y en a plusieurs. */
export function FormulaireOubli() {
  const { t } = useTraduction()
  const o = t.comptes.motDePasseOublie
  const [etat, action, enCours] = useActionState<EtatOubli, FormData>(demanderReinitialisation, undefined)

  if (etat?.statut === "envoye") {
    return <Panneau className="mt-6"><MailCheck className="size-8 text-indigo" aria-hidden /><p role="status" className="mt-3">{o.envoye}</p></Panneau>
  }
  if (etat?.statut === "choix" && etat.comptes) {
    return (
      <Panneau className="mt-6">
        <h2 className="text-xl font-semibold">{o.choixTitre}</h2>
        <p className="mt-2 text-sm text-ink-2">{o.choixDescription}</p>
        <ul className="mt-4 space-y-2">
          {etat.comptes.map(c => (
            <li key={c.contextId}>
              <form action={action} className="flex items-center gap-3 rounded-[var(--radius-sheet)] border border-line p-3">
                <UserRound className="size-5 shrink-0 text-ink-2" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.libelle}</span>
                <input type="hidden" name="selectionToken" value={etat.selectionToken} />
                <input type="hidden" name="contextId" value={c.contextId} />
                <Button type="submit" size="sm" disabled={enCours}>{o.choisir}</Button>
              </form>
            </li>
          ))}
        </ul>
      </Panneau>
    )
  }
  return (
    <Panneau className="mt-6">
      <form action={action} className="space-y-4" noValidate>
        <label className="block space-y-1 text-sm font-semibold">{o.identifiant}
          <Input name="principal" autoComplete="username" required className="h-11" aria-invalid={etat?.statut === "champManquant" || undefined} />
        </label>
        {etat?.statut && <p role="alert" className="text-sm text-hibiscus">{o[etat.statut as "champManquant" | "expire" | "indisponible"]}</p>}
        <Button type="submit" disabled={enCours} className="h-11 w-full text-base">{enCours ? o.envoiEnCours : o.envoyer}</Button>
      </form>
    </Panneau>
  )
}

/** Lien de réinitialisation reçu par e-mail : choix du nouveau mot de passe. */
export function FormulaireReinitialisation({ jeton }: { jeton: string }) {
  const { t } = useTraduction()
  const r = t.comptes.reinitialisation
  const e = t.comptes.inscription.erreurs
  const [etat, action, enCours] = useActionState<EtatReinitialisation, FormData>(reinitialiser, undefined)
  if (etat?.statut === "fait") {
    return (
      <Panneau className="mt-6">
        <CircleCheck className="size-8 text-kola" aria-hidden />
        <h2 className="mt-3 text-xl font-semibold">{r.titreFait}</h2>
        <p className="mt-2 text-ink-2">{r.fait}</p>
        <Link href="/connexion" className="mt-5 inline-flex h-11 items-center rounded-full bg-indigo px-6 font-heading font-semibold text-on-indigo hover:bg-indigo-hover">{t.comptes.connexion.seConnecter}</Link>
      </Panneau>
    )
  }
  const message = etat?.statut && { motDePasseCourt: e.motDePasseCourt, confirmationDifferente: e.confirmationDifferente, refuse: r.refuse, expire: r.expire, indisponible: r.indisponible }[etat.statut]
  return (
    <Panneau className="mt-6">
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="token" value={jeton} />
        <ChampMotDePasse libelle={r.nouveau} autoComplete="new-password" aide={t.comptes.inscription.aideMotDePasse} invalide={etat?.statut === "motDePasseCourt" || etat?.statut === "refuse"} />
        <ChampMotDePasse nom="confirmation" libelle={r.confirmation} autoComplete="new-password" invalide={etat?.statut === "confirmationDifferente"} />
        {message && (
          <div role="alert" className="text-sm text-hibiscus">
            <p>{message}</p>
            {etat?.statut === "expire" && <Link href="/mot-de-passe-oublie" className="mt-1 inline-block font-semibold text-indigo underline">{r.nouveauLien}</Link>}
          </div>
        )}
        <Button type="submit" disabled={enCours} className="h-11 w-full text-base">{enCours ? r.enregistrementEnCours : r.enregistrer}</Button>
      </form>
    </Panneau>
  )
}
