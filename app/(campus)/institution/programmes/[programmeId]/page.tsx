import type { Metadata } from "next";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { Layers, ShieldX, UserPlus } from "lucide-react";
import { ErreurAppelApi } from "@/api/erreurs";
import { AvisListePartielle } from "@/features/campus/composants";
import { EnTetePage, EtatVide, Panneau } from "@/components/commun/elements";
import { Pastille } from "@/components/commun/statut";
import {
  inscriptionsDe, matieresDe, programme as lireProgramme, uesDe,
  type Inscription, type Matiere, type Programme, type Ue
} from "@/features/campus/api-campus";
import { ActionsInscription, BoutonPublierProgramme, FormulaireInscription, FormulaireMatiere, FormulaireNouvelleVersion, FormulaireUe } from "@/features/campus/programmes";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";
import { rolesCourants } from "@/session/serveur";

export const metadata: Metadata = { title: "Programme" };

const TONS = { BROUILLON: "neutre", PUBLIE: "kola", ARCHIVE: "ochre" } as const;
const TONS_INSCRIPTION = { ACTIVE: "kola", SUSPENDUE: "ochre", ANNULEE: "hibiscus" } as const;

/**
 * Un programme vu par l'administrateur (ProgrammeService, InscriptionService). En brouillon :
 * ajout des UE et des matières, puis publication (définitive). Publié : structure figée,
 * inscription des étudiants, changement d'état de leurs inscriptions, et nouvelle version (copie en
 * brouillon, pour faire évoluer le programme sans toucher aux inscriptions). Programme inconnu ou
 * d'une autre institution : 404 (RNF-06).
 */
export default async function PageProgramme({ params }: { params: Promise<{ programmeId: string }> }) {
  const { programmeId } = await params;
  const t = await traductions();
  const p = t.campus.programmes;
  if (!(await rolesCourants()).includes("ADMINISTRATEUR")) {
    return <EtatVide icone={ShieldX} titre={t.campus.administrateur.refus.nonAdministrateur} titrePage />;
  }

  let donnees: { programme: Programme; ues: (Ue & { matieres: Matiere[] })[]; inscriptions: Inscription[]; totalInscriptions: number };
  try {
    const [info, ues] = await Promise.all([lireProgramme(programmeId), uesDe(programmeId)]);
    const [avecMatieres, inscriptions] = await Promise.all([
      Promise.all(ues.map(async ue => ({ ...ue, matieres: await matieresDe(ue.id) }))),
      info.etat === "PUBLIE" ? inscriptionsDe(programmeId) : Promise.resolve({ elements: [] as Inscription[], total: 0 })
    ]);
    donnees = { programme: info, ues: avecMatieres, inscriptions: inscriptions.elements, totalInscriptions: inscriptions.total };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }

  const { programme, ues, inscriptions, totalInscriptions } = donnees;
  const brouillon = programme.etat === "BROUILLON";
  const publie = programme.etat === "PUBLIE";
  const formatDate = dateSelon(await langueCourante());
  const nombre = new Intl.NumberFormat(await langueCourante() === "en" ? "en-GB" : "fr-FR");
  const totalCredits = ues.reduce((n, ue) => n + ue.credits, 0);

  return (
    <div className="space-y-8">
      <div>
        <nav aria-label={t.campus.classe.filAriane} className="mb-4 text-sm text-ink-2">
          <Link href="/institution/programmes" className="hover:underline">{p.titre}</Link>
          <span aria-hidden> / </span>{programme.intitule}
        </nav>
        <EnTetePage titre={programme.intitule} description={p.resume(programme.annee, programme.version)}
          actions={brouillon ? <BoutonPublierProgramme programmeId={programme.id} /> : undefined} />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
          <Pastille ton={TONS[programme.etat]}>{p.etats[programme.etat]}</Pastille>
          <span>{brouillon ? p.brouillon : publie ? p.publie : null}</span>
        </div>
      </div>

      <section aria-labelledby="titre-structure" className="space-y-4">
        <h2 id="titre-structure" className="font-heading text-lg font-semibold">
          {p.structure}{ues.length > 0 && <span className="ml-2 text-sm font-normal text-ink-2">{p.totalCredits(totalCredits)}</span>}
        </h2>
        {ues.length === 0
          ? <EtatVide icone={Layers} titre={p.aucuneUe}>{brouillon ? p.aucuneUeDetail : null}</EtatVide>
          : (
            <ul className="space-y-3">
              {ues.map(ue => (
                <li key={ue.id}>
                  <Panneau as="article" aria-label={`${ue.code} ${ue.intitule}`} className="space-y-3 p-5">
                    <h3 className="font-semibold"><span className="font-mono">{ue.code}</span> {ue.intitule}
                      <span className="ml-2 text-sm font-normal text-ink-2">{p.credits(ue.credits)}</span></h3>
                    {ue.matieres.length === 0
                      ? <p className="text-sm text-ink-2">{p.aucuneMatiere}</p>
                      : (
                        <ul className="space-y-1 text-sm">
                          {ue.matieres.map(m => (
                            <li key={m.id}>
                              <span className="font-medium">{m.intitule}</span>
                              <span className="text-ink-2">, {[p.coefficient(nombre.format(m.coefficient)), m.formateurId ? p.formateur(m.formateurId) : null].filter(Boolean).join(", ")}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    {brouillon && <FormulaireMatiere programmeId={programme.id} ue={ue} />}
                  </Panneau>
                </li>
              ))}
            </ul>
          )}
        {brouillon && <Panneau className="p-5"><FormulaireUe programmeId={programme.id} /></Panneau>}
      </section>

      {publie && <Panneau className="p-5"><FormulaireNouvelleVersion programme={programme} /></Panneau>}

      {publie && (
        <section aria-labelledby="titre-inscriptions" className="space-y-4">
          <h2 id="titre-inscriptions" className="font-heading text-lg font-semibold">{p.inscriptions}</h2>
          <Panneau className="p-5"><FormulaireInscription programmeId={programme.id} /></Panneau>
          {inscriptions.length === 0
            ? <EtatVide icone={UserPlus} titre={p.aucuneInscription}>{p.aucuneInscriptionDetail}</EtatVide>
            : (
              <>
              <AvisListePartielle affiches={inscriptions.length} total={totalInscriptions} t={t.campus} />
              <ul className="divide-y divide-line rounded-[var(--radius-sheet)] border border-line bg-surface">
                {[...inscriptions].sort((a, b) => a.etudiantId.localeCompare(b.etudiantId)).map(i => (
                  <li key={i.id} aria-label={i.etudiantId} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold">{i.etudiantId}</span>
                        <Pastille ton={TONS_INSCRIPTION[i.etat]}>{p.etatsInscription[i.etat]}</Pastille>
                      </p>
                      <p className="text-sm text-ink-2">{p.inscritLe(formatDate(i.dateInscription))}</p>
                    </div>
                    <ActionsInscription programmeId={programme.id} inscription={i} />
                  </li>
                ))}
              </ul>
              </>
            )}
        </section>
      )}
    </div>
  );
}
