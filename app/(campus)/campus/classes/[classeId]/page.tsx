import type { Metadata } from "next";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { FileText, UserMinus } from "lucide-react";
import { ErreurAppelApi } from "@/api/erreurs";
import { EnTetePage, EtatVide } from "@/components/commun/elements";
import { classe as lireClasse, ressourcesDe, type Classe, type Ressource } from "@/features/campus/api-campus";
import { ListeRessources } from "@/features/campus/composants";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";

export const metadata: Metadata = { title: "Ressources de la classe" };

/**
 * CU18 : ressources publiées d'une classe. Classe inconnue ou d'une autre institution : 404
 * (l'API ne distingue pas les deux, RNF-06). Étudiant retiré de la classe : 403 ACCES_REFUSE, dit
 * en clair (CU18, 2a).
 */
export default async function PageClasse({ params }: { params: Promise<{ classeId: string }> }) {
  const { classeId } = await params;
  const t = await traductions();
  const c = t.campus;

  let donnees: { classe: Classe; ressources: Ressource[]; total: number } | "retire";
  try {
    const [info, liste] = await Promise.all([lireClasse(classeId), ressourcesDe(classeId)]);
    donnees = { classe: info, ressources: liste.elements, total: liste.total };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi && (e.status === 404 || e.status === 400)) notFound();
    if (e instanceof ErreurAppelApi && e.status === 403) donnees = "retire";
    else throw e;
  }

  const fil = (nom?: string) => (
    <nav aria-label={c.classe.filAriane} className="mb-4 text-sm text-ink-2">
      <Link href="/campus/classes" className="hover:underline">{c.classes.titre}</Link>
      {nom && <><span aria-hidden> / </span>{nom}</>}
    </nav>
  );

  if (donnees === "retire") {
    return (
      <div>
        {fil()}
        <EtatVide icone={UserMinus} titre={c.classe.plusMembre} titrePage>{c.classe.plusMembreDetail}</EtatVide>
      </div>
    );
  }

  const { classe, ressources } = donnees;
  const publiees = ressources.filter(r => r.etat === "PUBLIEE");
  return (
    <div>
      {fil(classe.nom)}
      <EnTetePage titre={classe.nom} description={c.classe.description(classe.anneeAcademique)} />
      {classe.archivee && <p className="mt-2 text-sm font-medium text-ochre">{c.classe.archivee}</p>}
      <div className="mt-6">
        {publiees.length === 0
          ? <EtatVide icone={FileText} titre={c.classe.aucune}>{c.classe.aucuneDetail}</EtatVide>
          : <ListeRessources ressources={publiees} t={c} formatDate={dateSelon(await langueCourante())} total={donnees.total} />}
      </div>
    </div>
  );
}
