import type { Metadata } from "next";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { ShieldX, Users } from "lucide-react";
import { ErreurAppelApi } from "@/api/erreurs";
import { EnTetePage, EtatVide, Panneau } from "@/components/commun/elements";
import { BoutonArchiver, BoutonRetirer, FormulaireMembre } from "@/features/campus/administrateur";
import { classe as lireClasse, membresDe, programmes, type Classe, type MembreClasse, type Programme } from "@/features/campus/api-campus";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";
import { rolesCourants } from "@/session/serveur";

export const metadata: Metadata = { title: "Gérer la classe" };

const ORDRE_ROLES = { FORMATEUR: 0, TUTEUR: 1, ETUDIANT: 2 } as const;

/**
 * Classe vue par l'administrateur (campus.yaml) : membres, ajout, retrait, archivage. Classe
 * inconnue ou d'une autre institution : 404 (RNF-06). Sans le rôle d'administrateur : 403.
 */
export default async function PageClasseAdministrateur({ params }: { params: Promise<{ classeId: string }> }) {
  const { classeId } = await params;
  const t = await traductions();
  const c = t.campus;
  const a = c.administrateur;

  let donnees: { classe: Classe; membres: MembreClasse[]; programmes: Programme[] } | "refus" = "refus";
  if ((await rolesCourants()).includes("ADMINISTRATEUR")) try {
    const [info, membres, liste] = await Promise.all([lireClasse(classeId), membresDe(classeId), programmes()]);
    donnees = { classe: info, membres, programmes: liste.elements };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi && (e.status === 404 || e.status === 400)) notFound();
    if (e instanceof ErreurAppelApi && e.status === 403) donnees = "refus";
    else throw e;
  }

  const fil = (nom?: string) => (
    <nav aria-label={c.classe.filAriane} className="mb-4 text-sm text-ink-2">
      <Link href="/institution/classes" className="hover:underline">{a.classesTitre}</Link>
      {nom && <><span aria-hidden> / </span>{nom}</>}
    </nav>
  );

  if (donnees === "refus") {
    return <div>{fil()}<EtatVide icone={ShieldX} titre={a.refus.nonAdministrateur} titrePage /></div>;
  }

  const { classe, membres } = donnees;
  const programme = donnees.programmes.find(p => p.id === classe.programmeId);
  const formatDate = dateSelon(await langueCourante());
  const tries = [...membres].sort((x, y) => ORDRE_ROLES[x.role] - ORDRE_ROLES[y.role] || x.utilisateurId.localeCompare(y.utilisateurId));
  const modifiable = !classe.archivee;

  return (
    <div className="space-y-8">
      <div>
        {fil(classe.nom)}
        <EnTetePage titre={classe.nom} description={a.classeDescription(classe.anneeAcademique)}
          actions={modifiable ? <BoutonArchiver classeId={classe.id} /> : undefined} />
        {programme && <p className="mt-2 text-sm text-ink-2">{a.programmeDe(programme.intitule)}</p>}
        {classe.archivee && <p className="mt-2 text-sm font-medium text-ochre">{a.archivee}</p>}
      </div>
      {modifiable && <Panneau className="p-5"><FormulaireMembre classeId={classe.id} /></Panneau>}
      <section aria-labelledby="titre-membres" className="space-y-3">
        <h2 id="titre-membres" className="font-heading text-lg font-semibold">{a.membres}</h2>
        {tries.length === 0
          ? <EtatVide icone={Users} titre={a.aucunMembre}>{a.aucunMembreDetail}</EtatVide>
          : (
            <ul className="divide-y divide-line rounded-[var(--radius-sheet)] border border-line bg-surface">
              {tries.map(m => (
                <li key={m.id} aria-label={`${m.utilisateurId}, ${a.roles[m.role]}`} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm font-semibold">{m.utilisateurId}</p>
                    <p className="text-sm text-ink-2">{[a.roles[m.role], m.creeLe ? a.ajouteLe(formatDate(m.creeLe)) : null].filter(Boolean).join(", ")}</p>
                  </div>
                  {modifiable && <BoutonRetirer classeId={classe.id} membreId={m.id} utilisateurId={m.utilisateurId} />}
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  );
}
