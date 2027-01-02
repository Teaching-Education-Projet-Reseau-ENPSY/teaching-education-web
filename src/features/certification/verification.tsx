"use client"
import { useActionState, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"
import { chercherDocument, comparerFichier, type EtatRecherche, type ResultatEmpreinte } from "./actions-verification"
import { enHexadecimal } from "./regles"

/** Saisie du code imprimé sur le document. */
export function FormulaireVerification({ code }: { code?: string }) {
  const { t } = useTraduction()
  const v = t.verification
  const [etat, action, enCours] = useActionState<EtatRecherche, FormData>(chercherDocument, undefined)
  return (
    <form action={action} className="space-y-3" noValidate>
      <label htmlFor="code" className="block text-sm font-semibold">{v.champCode}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id="code" key={etat?.saisi ?? code} name="code" required maxLength={60} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          defaultValue={etat?.saisi ?? code ?? ""} placeholder="ABCD-EFGH-IJKL-MNOP-QRST" className="h-13 flex-1 bg-surface px-4 font-heading text-lg tracking-wide uppercase placeholder:text-ink-2 placeholder:tracking-normal md:text-lg"
          aria-invalid={etat ? true : undefined} aria-describedby="aide-code" />
        <Button type="submit" disabled={enCours} className="h-13 px-6 text-base">{enCours ? v.verificationEnCours : v.verifier}</Button>
      </div>
      <p id="aide-code" className="text-sm text-ink-2">{v.aideCode}</p>
      {etat && <p role="alert" className="text-sm text-hibiscus">{v.formatInvalide}</p>}
    </form>
  )
}

/** Compare un PDF reçu à celui qui a été délivré ; l'empreinte est calculée dans le navigateur. */
export function ComparaisonFichier({ code }: { code: string }) {
  const { t } = useTraduction()
  const v = t.verification
  const [resultat, setResultat] = useState<ResultatEmpreinte | null>(null)
  const [enCours, setEnCours] = useState(false)

  async function comparer(fichier: File | undefined) {
    setResultat(null)
    if (!fichier) return
    setEnCours(true)
    try {
      const empreinte = enHexadecimal(await crypto.subtle.digest("SHA-256", await fichier.arrayBuffer()))
      setResultat(await comparerFichier(code, empreinte))
    } catch {
      setResultat("indisponible")
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="space-y-3">
      <label className="block space-y-1 text-sm font-semibold">
        {v.champFichier}
        <Input type="file" accept="application/pdf,.pdf" disabled={enCours} className="h-11 pt-2" aria-describedby="aide-fichier"
          onChange={e => comparer(e.target.files?.[0])} />
        <span id="aide-fichier" className="block text-xs font-normal text-ink-2">{v.aideFichier}</span>
      </label>
      {enCours && <p role="status" className="text-sm text-ink-2">{v.comparaisonEnCours}</p>}
      {resultat === "concorde" && <p role="status" className="text-sm text-kola">{v.comparaison.concorde}</p>}
      {resultat && resultat !== "concorde" && <p role="alert" className="text-sm text-hibiscus">{v.comparaison[resultat]}</p>}
    </div>
  )
}
