"use client"
import { useActionState, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { AvecConfirmation, useSaisie } from "@/features/campus/formulaires"
import { useTraduction } from "@/i18n/client"
import { deposerFichier, effacerContenu, enregistrerContenu, preparerDepot, type EtatContenu, type EtatSimple } from "./actions"
import type { TypeUnite } from "./api-vendeur"
import { Retours } from "./formulaires"
import { TEXTE_MAX, TYPES_FICHIER, URL_MAX, controlerFichier } from "./regles"

type Etape = { nom: "repos" } | { nom: "preparation" } | { nom: "envoi"; pourcent: number } | { nom: "rattachement" }
type Envoi = { ok: true; kernelFileId: string } | { ok: false; motif: "session" | "echec" | "annule" }

/** Envoi par XMLHttpRequest : fetch ne dit pas l'avancement d'un envoi. */
function televerser(fichier: File, requete: XMLHttpRequest, avancement: (pourcent: number) => void): Promise<Envoi> {
  return new Promise(resoudre => {
    requete.upload.onprogress = e => { if (e.lengthComputable) avancement(Math.floor((e.loaded / e.total) * 100)) }
    requete.onload = () => {
      const id: unknown = requete.status === 201 ? requete.response?.kernelFileId : null
      if (typeof id === "string") resoudre({ ok: true, kernelFileId: id })
      else resoudre({ ok: false, motif: requete.status === 401 ? "session" : "echec" })
    }
    requete.onerror = () => resoudre({ ok: false, motif: "echec" })
    requete.onabort = () => resoudre({ ok: false, motif: "annule" })
    requete.open("POST", "/api/fichiers")
    requete.responseType = "json"
    const corps = new FormData()
    corps.append("file", fichier)
    requete.send(corps)
  })
}

/** Dépôt d'un fichier : contrôle, envoi avec avancement (annulable), puis rattachement à l'unité. */
export function DepotFichier({ coursId, uniteId, type, rempli }: { coursId: string; uniteId: string; type: "VIDEO" | "AUDIO" | "DOCUMENT"; rempli: boolean }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const k = v.contenu
  const champFichier = useRef<HTMLInputElement>(null)
  const requete = useRef<XMLHttpRequest | null>(null)
  const [etape, setEtape] = useState<Etape>({ nom: "repos" })
  const [erreur, setErreur] = useState<string>()
  const [succes, setSucces] = useState<string>()

  async function deposer() {
    setErreur(undefined)
    setSucces(undefined)
    const fichier = champFichier.current?.files?.[0]
    if (!fichier) return setErreur(k.erreurs.aucunFichier)
    const invalide = controlerFichier(type, fichier)
    if (invalide) return setErreur(k.erreurs[invalide])
    try {
      setEtape({ nom: "preparation" })
      const refus = await preparerDepot(coursId, uniteId, { type: fichier.type, size: fichier.size })
      if (refus) return setErreur(refus.erreur ? k.erreurs[refus.erreur] : v.refus[refus.refus ?? "indisponible"])
      setEtape({ nom: "envoi", pourcent: 0 })
      requete.current = new XMLHttpRequest()
      const envoi = await televerser(fichier, requete.current, pourcent => setEtape({ nom: "envoi", pourcent }))
      if (!envoi.ok) {
        if (envoi.motif === "annule") setSucces(k.annule)
        else setErreur(envoi.motif === "session" ? v.refus.session : k.erreurs.envoi)
        return
      }
      setEtape({ nom: "rattachement" })
      const depot = await deposerFichier(coursId, uniteId, { kernelFileId: envoi.kernelFileId, nom: fichier.name, type: fichier.type, taille: fichier.size })
      if (depot) return setErreur(v.refus[depot.refus])
      if (champFichier.current) champFichier.current.value = ""
      setSucces(k.depose)
    } catch {
      setErreur(k.erreurs.envoi) // réseau coupé pendant une action
    } finally {
      requete.current = null
      setEtape({ nom: "repos" })
    }
  }

  const occupe = etape.nom !== "repos"
  return (
    <div className="space-y-3">
      <label className="block space-y-1 text-sm font-semibold">
        {rempli ? k.remplacer : k.champFichier}
        <Input ref={champFichier} type="file" accept={[...TYPES_FICHIER[type], ...(type === "AUDIO" ? [".m4a"] : [])].join(",")} disabled={occupe} className="h-11 pt-2" aria-describedby="aide-depot" />
        <span id="aide-depot" className="block text-xs font-normal text-ink-2">{k.formats[type]}</span>
      </label>
      {etape.nom === "envoi" && (
        <div className="space-y-1">
          <progress max={100} value={etape.pourcent} className="h-2 w-full accent-(--indigo)" aria-label={k.envoi(etape.pourcent)} />
          <p className="text-sm text-ink-2">{k.envoi(etape.pourcent)}</p>
        </div>
      )}
      {etape.nom === "preparation" && <p role="status" className="text-sm text-ink-2">{k.preparation}</p>}
      {etape.nom === "rattachement" && <p role="status" className="text-sm text-ink-2">{k.rattachement}</p>}
      <Retours refus={erreur} succes={succes} />
      <div className="flex gap-2">
        <Button type="button" onClick={deposer} disabled={occupe} className="h-11">{occupe ? v.enCours : k.deposer}</Button>
        {etape.nom === "envoi" && <Button type="button" variant="outline" className="h-11" onClick={() => requete.current?.abort()}>{k.annulerEnvoi}</Button>}
      </div>
    </div>
  )
}

/** Texte, questions d'un quiz ou lien externe. */
export function FormulaireContenu({ coursId, uniteId, type, texte, url }: { coursId: string; uniteId: string; type: TypeUnite; texte: string; url: string }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const k = v.contenu
  const [etat, action, enCours] = useActionState<EtatContenu, FormData>(enregistrerContenu.bind(null, coursId, uniteId), undefined)
  const [saisie, retenir] = useSaisie(["texte", "url"] as const)
  const echec = Boolean(etat && !etat.enregistre)
  const valeur = type === "LIEN" ? (echec ? saisie.url : url) : (echec ? saisie.texte : texte)
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-3" noValidate>
      <label key={valeur} className="block space-y-1 text-sm font-semibold">
        {type === "LIEN" ? k.champUrl : type === "QUIZ" ? k.champQuiz : k.champTexte}
        {type === "LIEN"
          ? <Input name="url" type="url" required maxLength={URL_MAX} placeholder="https://" className="h-11" defaultValue={valeur} aria-invalid={etat?.erreur ? true : undefined} />
          : <Textarea name="texte" required rows={12} maxLength={TEXTE_MAX} defaultValue={valeur} aria-invalid={etat?.erreur ? true : undefined} />}
      </label>
      <Retours erreurs={etat?.erreur && [k.erreurs[etat.erreur]]} refus={etat?.refus && v.refus[etat.refus]} succes={etat?.enregistre && k.enregistre} />
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? v.enCours : k.enregistrer}</Button>
    </form>
  )
}

export function BoutonRetirerContenu({ coursId, uniteId }: { coursId: string; uniteId: string }) {
  const { t } = useTraduction()
  const k = t.vendeur.contenu
  const [etat, action, enCours] = useActionState<EtatSimple>(effacerContenu.bind(null, coursId, uniteId), undefined)
  return <AvecConfirmation libelle={k.retirer} question={k.questionRetirer} confirmer={k.confirmerRetirer} enCoursLibelle={t.vendeur.enCours} action={action} enCours={enCours} refus={etat && t.vendeur.refus[etat.refus]} />
}
