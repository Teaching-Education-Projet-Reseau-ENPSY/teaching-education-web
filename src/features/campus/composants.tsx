import Link from "next/link";
import { Archive, CalendarClock, FileText, ListChecks, NotebookPen } from "lucide-react";
import { Panneau } from "@/components/commun/elements";
import { Pastille } from "@/components/commun/statut";
import type { Dictionnaire } from "@/i18n/dictionnaires";
import type { Classe, Ressource, TypeRessource } from "./api-campus";

type T = Dictionnaire["campus"];

const ICONES: Record<TypeRessource, React.ElementType> = { FICHE_DE_COURS: FileText, TD: NotebookPen, QUIZ: ListChecks };

/**
 * Les listes du campus sont lues par pages de TAILLE_LISTE : au-delà, on dit combien d'éléments
 * ne sont pas affichés plutôt que de les taire.
 */
export function AvisListePartielle({ affiches, total, t }: { affiches: number; total?: number; t: T }) {
  if (total === undefined || total <= affiches) return null;
  return <p role="note" className="text-sm text-ink-2">{t.listePartielle(affiches, total)}</p>;
}

/** Classes actives en cartes cliquables, puis les classes archivées (consultation seule). */
/** `base` : espace de destination des liens (étudiant /campus/classes, formateur /campus/formateur/classes). */
export function ListeClasses({ classes, t, base = "/campus/classes", total }: { classes: readonly Classe[]; t: T; base?: string; total?: number }) {
  const actives = classes.filter(c => !c.archivee);
  const archivees = classes.filter(c => c.archivee);
  return (
    <>
      <AvisListePartielle affiches={classes.length} total={total} t={t} />
      <ul className="grid gap-4 md:grid-cols-2">
        {actives.map(c => (
          <li key={c.id} className="relative rounded-[var(--radius-sheet)] border border-line bg-surface p-5 hover:border-indigo">
            <h2 className="font-heading text-xl font-semibold">
              <Link href={`${base}/${c.id}`} className="after:absolute after:inset-0">{c.nom}</Link>
            </h2>
            <p className="mt-1 text-sm text-ink-2">{t.classes.annee(c.anneeAcademique)}</p>
          </li>
        ))}
      </ul>
      {archivees.length > 0 && (
        <section aria-labelledby="titre-archivees" className="mt-10">
          <h2 id="titre-archivees" className="flex items-center gap-2 font-heading text-lg font-semibold text-ink-2">
            <Archive className="size-4" aria-hidden /> {t.classes.archivees}
          </h2>
          <ul className="mt-3 space-y-2">
            {archivees.map(c => (
              <li key={c.id} className="text-sm">
                <Link href={`${base}/${c.id}`} className="font-medium hover:underline">{c.nom}</Link>
                <span className="text-ink-2">, {c.anneeAcademique} : {t.classes.consultationSeule}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/**
 * Ressources publiées d'une classe (CU18). L'ouverture du fichier attend un lien signé accessible
 * aux membres de la classe (façade fichiers de M9, ouvrirApresControle par M4) : le bouton est
 * remplacé par une mention en attendant.
 */
export function ListeRessources({ ressources, t, formatDate, formateur = false, actions, total }: {
  ressources: readonly Ressource[]; t: T; formatDate: (iso: string) => string;
  /** Nombre total côté API (pagination) : avis si toutes ne sont pas affichées. */
  total?: number;
  /** Vue du formateur : état de chaque ressource (brouillon, publiée) et date de création. */
  formateur?: boolean;
  actions?: (r: Ressource) => React.ReactNode;
}) {
  const triees = [...ressources].sort((a, b) => (b.creeLe ?? "").localeCompare(a.creeLe ?? ""));
  return (
    <>
    <AvisListePartielle affiches={ressources.length} total={total} t={t} />
    <ul className="space-y-3">
      {triees.map(r => {
        const Icone = ICONES[r.type];
        const details = [t.types[r.type], r.version > 1 ? t.classe.version(r.version) : null, r.creeLe ? (formateur ? t.formateur.creeeLe : t.classe.ajouteeLe)(formatDate(r.creeLe)) : null].filter(Boolean).join(", ");
        return (
          <li key={r.id}>
            <Panneau as="article" aria-label={r.titre} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
              <Icone className="size-7 shrink-0 text-indigo" aria-hidden />
              <div className="min-w-0 flex-1">
                <h2 className="flex flex-wrap items-center gap-2 font-semibold">
                  {r.titre}
                  {formateur && <Pastille ton={r.etat === "PUBLIEE" ? "kola" : "neutre"}>{t.formateur.etats[r.etat]}</Pastille>}
                </h2>
                <p className="text-sm text-ink-2">{details}</p>
                {r.echeance && <Pastille ton="ochre" icone={CalendarClock} className="mt-2">{t.classe.aRendre(formatDate(r.echeance))}</Pastille>}
              </div>
              {r.fichierId && <p className="text-xs text-ink-2 sm:max-w-40 sm:text-right">{t.classe.fichierBientot}</p>}
              {actions?.(r)}
            </Panneau>
          </li>
        );
      })}
    </ul>
    </>
  );
}
