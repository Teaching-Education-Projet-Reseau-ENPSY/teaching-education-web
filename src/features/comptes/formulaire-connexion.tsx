"use client"
import { useActionState, useState } from "react"
import Link from "next/link"
import { Building2, Store } from "lucide-react"
import { Panneau } from "@/components/commun/elements"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useTraduction } from "@/i18n/client"
import { connecter, type EtatConnexion } from "./actions"
import { ChampMotDePasse } from "./champ-mot-de-passe"

type Espace = "public" | "campus"

/** CU53 : un formulaire par type de compte ; les deux appellent la même Server Action. */
export function FormulaireConnexion({ suite, espaceInitial }: { suite?: string; espaceInitial: Espace }) {
  const { t } = useTraduction()
  const c = t.comptes.connexion
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(connecter, undefined)
  const [espace, setEspace] = useState<Espace>(espaceInitial)

  const champs = (e: Espace) => (
    <form action={action} className="mt-4 space-y-4" noValidate>
      <input type="hidden" name="espace" value={e} />
      {suite && <input type="hidden" name="suite" value={suite} />}
      {e === "campus" && (
        <label className="block space-y-1 text-sm font-semibold">
          {c.codeInstitution}
          <Input name="codeInstitution" autoComplete="organization" required defaultValue={etat?.codeInstitution}
            className="h-11 uppercase" aria-describedby="aide-code" aria-invalid={etat?.erreur ? true : undefined} />
          <span id="aide-code" className="block text-xs font-normal text-ink-2">{c.aideCode}</span>
        </label>
      )}
      <label className="block space-y-1 text-sm font-semibold">
        {e === "public" ? c.email : c.identifiantCampus}
        <Input name="principal" type={e === "public" ? "email" : "text"} autoComplete="username" required
          defaultValue={etat?.principal} className="h-11" aria-describedby={e === "campus" ? "aide-campus" : undefined}
          aria-invalid={etat?.erreur ? true : undefined} />
      </label>
      {e === "campus" && <p id="aide-campus" className="-mt-2 text-xs text-ink-2">{c.aideCampus}</p>}
      <ChampMotDePasse libelle={c.motDePasse} invalide={!!etat?.erreur} />
      <p className="-mt-1 text-right text-sm"><Link href="/mot-de-passe-oublie" className="font-semibold text-indigo underline-offset-4 hover:underline">{t.comptes.motDePasseOublie.lien}</Link></p>
      {etat?.erreur && <p role="alert" className="text-sm text-hibiscus">{c[etat.erreur]}</p>}
      <Button type="submit" disabled={enCours} className="h-11 w-full text-base">{enCours ? c.connexionEnCours : c.seConnecter}</Button>
      {e === "public" && <p className="text-center text-sm text-ink-2">{c.pasDeCompte} <Link href="/inscription" className="font-semibold text-indigo underline-offset-4 hover:underline">{c.creerCompte}</Link></p>}
    </form>
  )

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold">{c.titre}</h1>
      <p className="mt-2 text-ink-2">{c.description}</p>
      <Panneau className="mt-6">
        <Tabs value={espace} onValueChange={(v) => setEspace(v as Espace)}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="public"><Store className="size-4" aria-hidden /> {c.ongletPublic}</TabsTrigger>
            <TabsTrigger value="campus"><Building2 className="size-4" aria-hidden /> {c.ongletCampus}</TabsTrigger>
          </TabsList>
          <TabsContent value="public">{champs("public")}</TabsContent>
          <TabsContent value="campus">{champs("campus")}</TabsContent>
        </Tabs>
      </Panneau>
    </div>
  )
}

