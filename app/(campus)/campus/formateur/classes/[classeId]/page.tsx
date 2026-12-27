import type { Metadata } from "next";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { FileText, UserX } from "lucide-react";
import { ErreurAppelApi } from "@/api/erreurs";
import { EnTetePage, EtatVide, Panneau } from "@/components/commun/elements";
import { classe as lireClasse, membresDe, ressourcesDe, type Classe, type MembreClasse, type Ressource } from "@/features/campus/api-campus";
import { ListeRessources } from "@/features/campus/composants";
import { ActionsRessource, FormulaireRessource } from "@/features/campus/formateur";
import { compterMembres } from "@/features/campus/regles";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";

export const metadata: Metadata = { title: "Gérer la classe" };

/**
 * Classe vue par son formateur (campus.yaml) : toutes les ressources, brouillons compris, ajout en
 * brouillon, publication, suppression. Classe inconnue ou d'une autre institution : 404 (RNF-06).
 * Formateur non affecté : 403 ACCES_REFUSE, dit en clair. Classe archivée : consultation seule.
 */
export default async function PageClasseFormateur({ params }: { params: Promise<{ classeId: string }> }) {
  const { classeId } = await params;
  const t = await traductions();
  const c = t.campus;
  const f = c.formateur;

  let donnees: { classe: Classe; ressources: Ressource[]; membres: MembreClasse[] } | "nonAffecte";
  try {
    const [info, liste, membres] = await Promise.all([lireClasse(classeId), ressourcesDe(classeId), membresDe(classeId)]);
    donnees = { classe: info, ressources: liste.elements, membres };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi && (e.status === 404 || e.status === 400)) notFound();
    if (e instanceof ErreurAppelApi && e.status === 403) donnees = "nonAffecte";
    else throw e;
  }

  const fil = (nom?: string) => (
    <nav aria-label={c.classe.filAriane} className="mb-4 text-sm text-ink-2">
      <Link href="/campus/formateur/classes" className="hover:underline">{f.classesTitre}</Link>
      {nom && <><span aria-hidden> / </span>{nom}</>}
    </nav>
  );

  if (donnees === "nonAffecte") {
    return (
      <div>
        {fil()}
        <EtatVide icone={UserX} titre={f.nonAffecte} titrePage>{f.nonAffecteDetail}</EtatVide>
      </div>
    );
  }

  const { classe, ressources, membres } = donnees;
  const effectifs = compterMembres(membres);
  const modifiable = !classe.archivee;
  return (
    <div className="space-y-8">
      <div>
        {fil(classe.nom)}
        <EnTetePage titre={classe.nom} description={f.classeDescription(classe.anneeAcademique)} />
        <p className="mt-2 text-sm text-ink-2">{f.membres(effectifs.formateurs, effectifs.etudiants)}</p>
        {classe.archivee && <p className="mt-2 text-sm font-medium text-ochre">{f.archivee}</p>}
      </div>
      {modifiable && <Panneau className="p-5"><FormulaireRessource classeId={classe.id} /></Panneau>}
      <section aria-labelledby="titre-ressources" className="space-y-3">
        <h2 id="titre-ressources" className="font-heading text-lg font-semibold">{f.ressources}</h2>
        {ressources.length === 0
          ? <EtatVide icone={FileText} titre={f.aucuneRessource}>{f.aucuneRessourceDetail}</EtatVide>
          : <ListeRessources ressources={ressources} t={c} formatDate={dateSelon(await langueCourante())} formateur
              actions={modifiable ? r => <ActionsRessource classeId={classe.id} ressource={r} /> : undefined} />}
      </section>
    </div>
  );
}
