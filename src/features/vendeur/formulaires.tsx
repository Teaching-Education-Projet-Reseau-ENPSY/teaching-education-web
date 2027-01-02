"use client"
import { startTransition, useActionState, useState } from "react"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { AvecConfirmation, champ, useSaisie } from "@/features/campus/formulaires"
import { DIFFUSIONS, LANGUES, NIVEAUX } from "@/features/catalogue/regles"
import { useTraduction } from "@/i18n/client"
import {
  changerTitreSection, choisirDiffusion, creer, creerVersion, decrire, decrireUnite, effacerSection, effacerUnite, nouvelleSection, nouvelleUnite,
  placerSection, placerUnite, soumettre, type EtatDescriptif, type EtatSimple, type EtatTitre, type EtatUnite
} from "./actions"
import type { Unite, Version } from "./api-vendeur"
import { CATEGORIE_MAX, DESCRIPTION_MAX, ELEMENTS_MAX, TITRE_MAX, TYPES_UNITE, droitPossible, uniteChangee, type ErreurDescriptif } from "./regles"

/** Erreurs de saisie, refus de l'API et confirmation d'un formulaire. */
export function Retours({ erreurs, refus, succes }: { erreurs?: string[]; refus?: string; succes?: string }) {
  return (
    <>
      {erreurs && erreurs.length > 0 && <ul role="alert" className="space-y-1 text-sm text-hibiscus">{erreurs.map(e => <li key={e}>{e}</li>)}</ul>}
      {refus && <p role="alert" className="text-sm text-hibiscus">{refus}</p>}
      {succes && <p role="status" className="text-sm text-kola">{succes}</p>}
    </>
  )
}

const libelleChamp = "block space-y-1 text-sm font-semibold"
const CHAMPS_DESCRIPTIF = ["titre", "description", "langue", "categorie", "niveau", "diffusion"] as const

function ChampsDescriptif({ valeurs, erreurs }: { valeurs: Partial<Record<(typeof CHAMPS_DESCRIPTIF)[number], string>>; erreurs?: ErreurDescriptif[] }) {
  const { t } = useTraduction()
  const d = t.vendeur.descriptif
  const invalide = (n: ErreurDescriptif) => erreurs?.includes(n) ? true : undefined
  return (
    <>
      <label className={libelleChamp}>
        {d.champTitre}
        <Input name="titre" required maxLength={TITRE_MAX} className="h-11" defaultValue={valeurs.titre} aria-invalid={invalide("titre")} />
      </label>
      <label className={libelleChamp}>
        {d.champDescription}
        <Textarea name="description" rows={5} maxLength={DESCRIPTION_MAX} defaultValue={valeurs.description} aria-invalid={invalide("description")} />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={libelleChamp}>
          {d.champCategorie}
          <Input name="categorie" maxLength={CATEGORIE_MAX} className="h-11" defaultValue={valeurs.categorie} aria-invalid={invalide("categorie")} aria-describedby="aide-categorie" />
          <span id="aide-categorie" className="block text-xs font-normal text-ink-2">{d.aideCategorie}</span>
        </label>
        <label className={libelleChamp}>
          {d.champNiveau}
          <select name="niveau" defaultValue={valeurs.niveau ?? ""} className={champ}>
            <option value="">{d.aucunNiveau}</option>
            {NIVEAUX.map(n => <option key={n} value={n}>{t.catalogue.niveaux[n]}</option>)}
          </select>
        </label>
        <label className={libelleChamp}>
          {d.champLangue}
          <select name="langue" defaultValue={valeurs.langue || "fr"} className={champ} aria-invalid={invalide("langue")}>
            {/* Une langue déjà enregistrée hors de la liste reste proposée, pour ne pas la changer en silence. */}
            {[...new Set([...LANGUES, valeurs.langue || "fr"])].map(l => <option key={l} value={l}>{t.catalogue.langues[l] ?? l}</option>)}
          </select>
        </label>
      </div>
    </>
  )
}

function ChampDiffusion({ valeur }: { valeur?: string }) {
  const { t } = useTraduction()
  const d = t.vendeur.descriptif
  return (
    <fieldset aria-describedby="aide-diffusion">
      <legend className="mb-2 text-sm font-semibold">{d.champDiffusion}</legend>
      <div className="flex flex-col gap-3 sm:flex-row">
        {DIFFUSIONS.map(x => (
          <label key={x} className="flex flex-1 cursor-pointer items-start gap-3 rounded-[var(--radius)] border-2 border-line p-3 has-checked:border-ink">
            <input type="radio" name="diffusion" value={x} defaultChecked={(valeur || "PUBLIC_GRATUIT") === x} className="mt-1 size-4 accent-(--indigo)" />
            <span><span className="block font-semibold">{t.vendeur.diffusions[x]}</span><span className="block text-sm text-ink-2">{d.detailsDiffusion[x]}</span></span>
          </label>
        ))}
      </div>
      <p id="aide-diffusion" className="mt-2 text-xs text-ink-2">{d.aideDiffusion}</p>
    </fieldset>
  )
}

/** « Créer un cours » (CreerCoursRequete). Réussite : le cours s'ouvre. */
export function FormulaireNouveauCours() {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatDescriptif, FormData>(creer, undefined)
  const [saisie, retenir] = useSaisie(CHAMPS_DESCRIPTIF)
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-label={v.creation.titre}>
      <ChampsDescriptif valeurs={saisie} erreurs={etat?.erreurs} />
      <ChampDiffusion valeur={saisie.diffusion} />
      <Retours erreurs={etat?.erreurs?.map(e => v.descriptif.erreurs[e])} refus={etat?.refus && v.refus[etat.refus]} />
      <Button type="submit" disabled={enCours} className="h-11">{enCours ? v.enCours : v.creation.bouton}</Button>
    </form>
  )
}

export function FormulaireDescriptif({ coursId, version }: { coursId: string; version: Pick<Version, "titre" | "description" | "langue" | "categorie" | "niveau"> }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatDescriptif, FormData>(decrire.bind(null, coursId), undefined)
  const [saisie, retenir] = useSaisie(CHAMPS_DESCRIPTIF)
  const enregistre = { titre: version.titre, description: version.description ?? "", langue: version.langue, categorie: version.categorie ?? "", niveau: version.niveau ?? "" }
  // La saisie n'est reprise qu'après un échec ; sinon le formulaire montre ce que l'API a enregistré.
  const valeurs = etat && !etat.enregistre ? { ...enregistre, ...saisie } : enregistre
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-labelledby="titre-descriptif">
      <h2 id="titre-descriptif" className="font-heading text-lg font-semibold">{v.descriptif.titre}</h2>
      <div key={JSON.stringify(valeurs)} className="space-y-4"><ChampsDescriptif valeurs={valeurs} erreurs={etat?.erreurs} /></div>
      <Retours erreurs={etat?.erreurs?.map(e => v.descriptif.erreurs[e])} refus={etat?.refus && v.refus[etat.refus]} succes={etat?.enregistre && v.enregistre} />
      <Button type="submit" variant="outline" disabled={enCours} className="h-11">{enCours ? v.enCours : v.enregistrer}</Button>
    </form>
  )
}

/** Gratuit ou payant, tant que la première version n'est pas soumise. */
export function FormulaireDiffusion({ coursId, diffusion }: { coursId: string; diffusion: string }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatSimple, FormData>(choisirDiffusion.bind(null, coursId), undefined)
  return (
    <form action={action} className="space-y-3">
      <div key={diffusion}><ChampDiffusion valeur={diffusion} /></div>
      <Retours refus={etat && v.refus[etat.refus]} />
      <Button type="submit" variant="outline" disabled={enCours}>{enCours ? v.enCours : v.descriptif.changerDiffusion}</Button>
    </form>
  )
}

export function BoutonSoumettre({ coursId }: { coursId: string }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatSimple>(soumettre.bind(null, coursId), undefined)
  return <AvecConfirmation libelle={v.soumission.bouton} question={v.soumission.question} confirmer={v.soumission.confirmer} enCoursLibelle={v.enCours} action={action} enCours={enCours} refus={etat && v.refus[etat.refus]} variante="default" />
}

export function BoutonNouvelleVersion({ coursId }: { coursId: string }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatSimple>(creerVersion.bind(null, coursId), undefined)
  return <AvecConfirmation libelle={v.nouvelleVersion.bouton} question={v.nouvelleVersion.question} confirmer={v.nouvelleVersion.confirmer} enCoursLibelle={v.enCours} action={action} enCours={enCours} refus={etat && v.refus[etat.refus]} />
}

// ------------------------------------------------------------------ plan

function BoutonPlacer({ sens, titre, action }: { sens: "monter" | "descendre"; titre: string; action: () => Promise<EtatSimple> }) {
  const { t } = useTraduction()
  const [etat, envoyer, enCours] = useActionState<EtatSimple>(action, undefined)
  const Icone = sens === "monter" ? ArrowUp : ArrowDown
  return (
    <form action={envoyer}>
      <Button type="submit" variant="ghost" size="icon-lg" disabled={enCours} aria-label={t.vendeur.plan[sens](titre)}><Icone aria-hidden /></Button>
      {etat && <p role="alert" className="text-sm text-hibiscus">{t.vendeur.refus[etat.refus]}</p>}
    </form>
  )
}

/** Monter et descendre d'un rang ; les boutons sans effet ne sont pas affichés. */
export function PlacerSection({ coursId, section, rang, total }: { coursId: string; section: { id: string; titre: string }; rang: number; total: number }) {
  return (
    <div className="flex">
      {rang > 1 && <BoutonPlacer sens="monter" titre={section.titre} action={placerSection.bind(null, coursId, section.id, rang - 1)} />}
      {rang < total && <BoutonPlacer sens="descendre" titre={section.titre} action={placerSection.bind(null, coursId, section.id, rang + 1)} />}
    </div>
  )
}

/** Aux bords d'une section, l'unité passe à la section voisine. */
export function PlacerUnite({ coursId, unite, section, rang, total, precedente, suivante }: {
  coursId: string; unite: { id: string; titre: string }; section: string; rang: number; total: number
  precedente?: { id: string; taille: number }; suivante?: { id: string }
}) {
  const monter = rang > 1 ? { section, position: rang - 1 } : precedente ? { section: precedente.id, position: precedente.taille + 1 } : null
  const descendre = rang < total ? { section, position: rang + 1 } : suivante ? { section: suivante.id, position: 1 } : null
  return (
    <div className="flex">
      {monter && <BoutonPlacer sens="monter" titre={unite.titre} action={placerUnite.bind(null, coursId, unite.id, monter.section, monter.position)} />}
      {descendre && <BoutonPlacer sens="descendre" titre={unite.titre} action={placerUnite.bind(null, coursId, unite.id, descendre.section, descendre.position)} />}
    </div>
  )
}

export function FormulaireSection({ coursId }: { coursId: string }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatTitre, FormData>(nouvelleSection.bind(null, coursId), undefined)
  const [saisie, retenir] = useSaisie(["titre"] as const)
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-3" noValidate>
      <label className={libelleChamp}>
        {v.plan.champSection}
        <Input name="titre" required maxLength={TITRE_MAX} className="h-11" defaultValue={etat?.enregistre ? "" : saisie.titre} aria-invalid={etat?.erreur} />
      </label>
      <Retours erreurs={etat?.erreur && [v.plan.erreurTitre]} refus={etat?.refus && v.refus[etat.refus]} succes={etat?.enregistre && v.plan.sectionAjoutee(etat.enregistre)} />
      <Button type="submit" variant="outline" disabled={enCours} className="h-11">{enCours ? v.enCours : v.plan.ajouterSection}</Button>
    </form>
  )
}

/** Titre de la section modifiable sur place ; « Enregistrer » n'apparaît que si le titre a changé. */
export function EnTeteSection({ coursId, section, rang, total, unites }: { coursId: string; section: { id: string; titre: string }; rang: number; total: number; unites: number }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [titre, setTitre] = useState(section.titre)
  const [etat, envoyer, enCours] = useActionState<EtatTitre, FormData>(changerTitreSection.bind(null, coursId, section.id), undefined)
  const [suppression, supprimer, suppressionEnCours] = useActionState<EtatSimple>(effacerSection.bind(null, coursId, section.id), undefined)
  const change = titre.trim() !== section.titre
  const formulaire = `section-${section.id}`
  return (
    <div className="space-y-2">
      <form id={formulaire} className="hidden" noValidate onSubmit={e => { e.preventDefault(); const f = new FormData(); f.set("titre", titre); startTransition(() => envoyer(f)) }} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="text-sm font-semibold text-ink-2">{v.plan.rang(rang)}<span className="sr-only"> : {section.titre}</span></h3>
        <Input form={formulaire} value={titre} onChange={e => setTitre(e.target.value)} required maxLength={TITRE_MAX} aria-label={v.plan.champRenommer}
          aria-invalid={etat?.erreur && change ? true : undefined} className="h-10 min-w-40 flex-1 font-semibold" />
        {change && <Button type="submit" form={formulaire} disabled={enCours}>{enCours ? v.enCours : v.enregistrer}</Button>}
        <PlacerSection coursId={coursId} section={section} rang={rang} total={total} />
        <AvecConfirmation libelle={v.plan.supprimerSection(section.titre)} question={v.plan.questionSection(unites)} confirmer={v.plan.confirmerSuppression}
          enCoursLibelle={v.enCours} action={supprimer} enCours={suppressionEnCours} refus={suppression && v.refus[suppression.refus]} icone={Trash2} />
      </div>
      <Retours erreurs={change && etat?.erreur ? [v.plan.erreurTitre] : undefined} refus={etat?.refus && v.refus[etat.refus]} succes={!change && etat?.enregistre ? v.enregistre : undefined} />
    </div>
  )
}

const DROITS_UNITE = ["obligatoire", "telechargeable", "apercu"] as const

/**
 * Une unité modifiable sur place, comme dans l'éditeur de la maquette : titre, type, options, rang
 * (`children`) et suppression. Le contenu se dépose sur la page de l'unité. La saisie est gardée
 * tant qu'elle n'est pas enregistrée ; « Enregistrer » n'apparaît que si quelque chose a changé.
 */
export function LigneUnite({ coursId, unite, contenu, children }: {
  coursId: string; unite: Omit<Unite, "contenu"> & { rempli: boolean }; contenu: React.ReactNode; children: React.ReactNode
}) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [saisie, setSaisie] = useState({ titre: unite.titre, type: unite.type, obligatoire: unite.obligatoire, telechargeable: unite.telechargeable, apercu: unite.apercu })
  const [etat, envoyer, enCours] = useActionState<EtatUnite, FormData>(decrireUnite.bind(null, coursId, unite.id), undefined)
  const change = uniteChangee(unite, saisie)
  const formulaire = `unite-${unite.id}`
  const erreurs = change ? etat?.erreurs : undefined
  const enregistrer = () => {
    const f = new FormData()
    f.set("titre", saisie.titre)
    f.set("type", saisie.type)
    for (const d of DROITS_UNITE) if (saisie[d]) f.set(d, "on")
    // Réglé sur la page de l'unité : renvoyé tel quel, sinon l'API l'effacerait.
    if (unite.nombreElements) f.set("nombreElements", String(unite.nombreElements))
    startTransition(() => envoyer(f))
  }
  return (
    <div className="space-y-2">
      <form id={formulaire} className="hidden" noValidate onSubmit={e => { e.preventDefault(); enregistrer() }} />
      <div className="grid gap-2 sm:grid-cols-[1fr_9rem]">
        <Input form={formulaire} value={saisie.titre} onChange={e => setSaisie({ ...saisie, titre: e.target.value })} required maxLength={TITRE_MAX}
          aria-label={v.unite.champTitre} aria-invalid={erreurs?.includes("titre") ? true : undefined} className="h-10" />
        <select form={formulaire} value={saisie.type} disabled={unite.rempli} title={unite.rempli ? v.unite.typeFige : undefined} aria-label={v.unite.champType}
          onChange={e => setSaisie({ ...saisie, type: e.target.value as Unite["type"] })} className="h-10 rounded-[var(--radius)] border border-line bg-surface px-2 text-sm disabled:text-ink-2">
          {TYPES_UNITE.map(x => <option key={x} value={x}>{t.catalogue.types[x]}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {DROITS_UNITE.map(d => (
          <label key={d} className="inline-flex items-center gap-2">
            <input type="checkbox" form={formulaire} checked={saisie[d]} disabled={!saisie[d] && !droitPossible(d, saisie.type)}
              onChange={e => setSaisie({ ...saisie, [d]: e.target.checked })} className="size-4 accent-(--indigo)" />{v.unite.courts[d]}
          </label>
        ))}
        {contenu}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
          {change && <Button type="submit" form={formulaire} disabled={enCours}>{enCours ? v.enCours : v.enregistrer}</Button>}
          {children}
          <BoutonSupprimerUnite coursId={coursId} uniteId={unite.id} titre={unite.titre} />
        </div>
      </div>
      <Retours erreurs={erreurs?.map(e => v.unite.erreurs[e])} refus={etat?.refus && v.refus[etat.refus]} succes={!change && etat?.enregistre ? v.enregistre : undefined} />
    </div>
  )
}

const CHAMPS_UNITE = ["titre", "type", "nombreElements", "obligatoire", "telechargeable", "apercu"] as const

function ChampsUnite({ valeurs, erreurs, typeFige, prefixe }: {
  valeurs: Partial<Record<(typeof CHAMPS_UNITE)[number], string>>; erreurs?: string[]; typeFige?: boolean; prefixe: string
}) {
  const { t } = useTraduction()
  const u = t.vendeur.unite
  const invalide = (n: string) => erreurs?.includes(n) ? true : undefined
  const case_ = (nom: "obligatoire" | "telechargeable" | "apercu") => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={nom} defaultChecked={valeurs[nom] === "on"} className="size-4 accent-(--indigo)" />{u[nom]}
    </label>
  )
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <label className={libelleChamp}>
          {u.champTitre}
          <Input name="titre" required maxLength={TITRE_MAX} className="h-11" defaultValue={valeurs.titre} aria-invalid={invalide("titre")} />
        </label>
        <label className={libelleChamp}>
          {u.champType}
          <select name="type" defaultValue={valeurs.type || "VIDEO"} className={champ} aria-invalid={invalide("type") ?? invalide("apercuQuiz")} aria-describedby={typeFige ? `${prefixe}-type` : undefined}>
            {TYPES_UNITE.filter(x => !typeFige || x === valeurs.type).map(x => <option key={x} value={x}>{t.catalogue.types[x]}</option>)}
          </select>
          {typeFige && <span id={`${prefixe}-type`} className="block text-xs font-normal text-ink-2">{u.typeFige}</span>}
        </label>
        <label className={libelleChamp}>
          {u.champNombre}
          <Input name="nombreElements" type="number" min={1} max={ELEMENTS_MAX} step={1} inputMode="numeric" className="h-11" defaultValue={valeurs.nombreElements}
            aria-invalid={invalide("nombreElements")} aria-describedby={`${prefixe}-nombre`} />
          <span id={`${prefixe}-nombre`} className="block text-xs font-normal text-ink-2">{u.aideNombre}</span>
        </label>
      </div>
      <div className="flex flex-col gap-2">{case_("obligatoire")}{case_("telechargeable")}{case_("apercu")}</div>
    </>
  )
}

/** « Ajouter une unité » (UniteRequete), repliée sous chaque section. */
export function FormulaireNouvelleUnite({ coursId, section }: { coursId: string; section: { id: string; titre: string } }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatUnite, FormData>(nouvelleUnite.bind(null, coursId, section.id), undefined)
  const [saisie, retenir] = useSaisie(CHAMPS_UNITE)
  const valeurs = etat ? saisie : { obligatoire: "on" }
  return (
    <details open={etat ? true : undefined}>
      <summary className={buttonVariants({ variant: "outline", className: "cursor-pointer list-none [&::-webkit-details-marker]:hidden" })} aria-label={v.plan.ajouterUniteA(section.titre)}><Plus aria-hidden />{v.plan.ajouterUnite}</summary>
      <form action={f => { retenir(f); action(f) }} className="mt-4 space-y-4" noValidate aria-label={v.plan.ajouterUniteA(section.titre)}>
        <div key={JSON.stringify(valeurs)} className="space-y-4"><ChampsUnite valeurs={valeurs} erreurs={etat?.erreurs} prefixe={section.id} /></div>
        <Retours erreurs={etat?.erreurs?.map(e => v.unite.erreurs[e])} refus={etat?.refus && v.refus[etat.refus]} />
        <Button type="submit" disabled={enCours} className="h-11">{enCours ? v.enCours : v.unite.bouton}</Button>
      </form>
    </details>
  )
}

export function FormulaireUnite({ coursId, unite }: { coursId: string; unite: Omit<Unite, "contenu"> & { rempli: boolean } }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatUnite, FormData>(decrireUnite.bind(null, coursId, unite.id), undefined)
  const [saisie, retenir] = useSaisie(CHAMPS_UNITE)
  const coche = (b: boolean) => (b ? "on" : "")
  const enregistre = {
    titre: unite.titre, type: unite.type, nombreElements: unite.nombreElements ? String(unite.nombreElements) : "",
    obligatoire: coche(unite.obligatoire), telechargeable: coche(unite.telechargeable), apercu: coche(unite.apercu)
  }
  const valeurs = etat && !etat.enregistre ? { ...enregistre, ...saisie } : enregistre
  return (
    <form action={f => { retenir(f); action(f) }} className="space-y-4" noValidate aria-labelledby="titre-unite">
      <h2 id="titre-unite" className="font-heading text-lg font-semibold">{v.unite.description}</h2>
      <div key={JSON.stringify(valeurs)} className="space-y-4"><ChampsUnite valeurs={valeurs} erreurs={etat?.erreurs} typeFige={unite.rempli} prefixe="unite" /></div>
      <Retours erreurs={etat?.erreurs?.map(e => v.unite.erreurs[e])} refus={etat?.refus && v.refus[etat.refus]} succes={etat?.enregistre && v.enregistre} />
      <Button type="submit" variant="outline" disabled={enCours} className="h-11">{enCours ? v.enCours : v.enregistrer}</Button>
    </form>
  )
}

/** `titre` : dans le plan, où le bouton est une icône qui doit nommer son unité. */
export function BoutonSupprimerUnite({ coursId, uniteId, titre }: { coursId: string; uniteId: string; titre?: string }) {
  const { t } = useTraduction()
  const v = t.vendeur
  const [etat, action, enCours] = useActionState<EtatSimple>(effacerUnite.bind(null, coursId, uniteId), undefined)
  return <AvecConfirmation libelle={titre ? v.unite.supprimerUnite(titre) : v.unite.supprimer} question={v.unite.question} confirmer={v.plan.confirmerSuppression} enCoursLibelle={v.enCours} action={action} enCours={enCours} refus={etat && v.refus[etat.refus]} variante="destructive" icone={titre ? Trash2 : undefined} />
}
