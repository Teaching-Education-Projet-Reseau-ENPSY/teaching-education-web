"use client"
import { useActionState } from "react"
import Link from "next/link"
import { Panneau } from "@/components/commun/elements"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"
import { inscrire, type EtatInscription } from "./actions-inscription"
import { ChampMotDePasse } from "./champ-mot-de-passe"

/** CU01 : créer un compte public (apprenant et, plus tard, formateur indépendant). */
export function FormulaireInscription() {
  const { t } = useTraduction()
  const c = t.comptes.inscription
  const [etat, action, enCours] = useActionState<EtatInscription, FormData>(inscrire, undefined)
  const v = etat?.valeurs
  const invalide = (...e: string[]) => (etat?.erreur && e.includes(etat.erreur)) || undefined
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold">{c.titre}</h1>
      <p className="mt-2 text-ink-2">{c.description}</p>
      <Panneau className="mt-6">
        {/* key : les champs reprennent les valeurs renvoyées après une erreur. */}
        <form key={JSON.stringify(v ?? {})} action={action} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1 text-sm font-semibold">{c.prenom}
              <Input name="prenom" autoComplete="given-name" required defaultValue={v?.prenom} className="h-11" aria-invalid={invalide("champsManquants")} />
            </label>
            <label className="block space-y-1 text-sm font-semibold">{c.nom}
              <Input name="nom" autoComplete="family-name" required defaultValue={v?.nom} className="h-11" aria-invalid={invalide("champsManquants")} />
            </label>
          </div>
          <label className="block space-y-1 text-sm font-semibold">{c.email}
            <Input name="email" type="email" autoComplete="email" required defaultValue={v?.email} className="h-11" aria-invalid={invalide("champsManquants", "emailInvalide", "emailUtilise")} />
          </label>
          <ChampMotDePasse libelle={c.motDePasse} autoComplete="new-password" aide={c.aideMotDePasse} invalide={!!invalide("motDePasseCourt", "refuse")} />
          <ChampMotDePasse nom="confirmation" libelle={c.confirmation} autoComplete="new-password" invalide={!!invalide("confirmationDifferente")} />
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="politique" value="oui" required className="mt-1 size-4 shrink-0 accent-indigo" aria-invalid={invalide("politiqueRefusee")} />
            <span>{c.politique}</span>
          </label>
          {etat?.erreur && (
            <div role="alert" className="text-sm text-hibiscus">
              <p>{c.erreurs[etat.erreur]}</p>
              {etat.erreur === "emailUtilise" && (
                <p className="mt-1 text-ink">
                  {c.emailUtiliseActions}{" "}
                  <Link href="/connexion" className="font-semibold text-indigo underline">{c.seConnecter}</Link>
                  {" · "}
                  <Link href="/mot-de-passe-oublie" className="font-semibold text-indigo underline">{t.comptes.motDePasseOublie.lien}</Link>
                </p>
              )}
            </div>
          )}
          <Button type="submit" disabled={enCours} className="h-11 w-full text-base">{enCours ? c.creationEnCours : c.creer}</Button>
          <p className="text-center text-sm text-ink-2">{c.dejaInscrit} <Link href="/connexion" className="font-semibold text-indigo underline-offset-4 hover:underline">{c.seConnecter}</Link></p>
        </form>
      </Panneau>
    </div>
  )
}
