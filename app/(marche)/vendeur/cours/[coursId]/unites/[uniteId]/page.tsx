import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { EnTetePage, Panneau, TitrePanneau } from "@/components/commun/elements";
import { lireCours } from "@/features/vendeur/api-vendeur";
import { BoutonRetirerContenu, DepotFichier, FormulaireContenu } from "@/features/vendeur/contenu";
import { BoutonSupprimerUnite, FormulaireUnite } from "@/features/vendeur/formulaires";
import { lirePage } from "@/features/vendeur/refus";
import { lienValide, modifiable, trouverUnite } from "@/features/vendeur/regles";
import { traductions } from "@/i18n/serveur";
import { exigerConnexion } from "@/session/serveur";

export const metadata: Metadata = { title: "Unité de cours", robots: { index: false } };

/** Une unité vue par l'auteur : description et contenu (fichier, texte, quiz ou lien). Lecture seule si la version est figée. */
export default async function PageUnite({ params }: { params: Promise<{ coursId: string; uniteId: string }> }) {
  const { coursId, uniteId } = await params;
  const retour = `/vendeur/cours/${encodeURIComponent(coursId)}`;
  const adresse = `${retour}/unites/${encodeURIComponent(uniteId)}`;
  await exigerConnexion(adresse);
  const cours = await lirePage(adresse, lireCours(coursId));
  const trouvee = trouverUnite(cours, uniteId);
  if (!trouvee) notFound();
  const { unite, section } = trouvee;
  const { contenu, ...description } = unite;
  const t = await traductions();
  const v = t.vendeur;
  const edition = modifiable(cours.version.etat);
  const fichier = contenu?.lienLecture && lienValide(contenu.lienLecture) ? contenu.lienLecture : null;
  const lien = contenu?.url && lienValide(contenu.url) ? contenu.url : null;
  const ouvrir = "inline-flex items-center gap-1.5 font-semibold text-indigo hover:underline";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pt-8 sm:px-6">
      <div>
        <nav aria-label={v.fil} className="mb-4 text-sm text-ink-2">
          <Link href="/vendeur/cours" className="hover:underline">{v.titre}</Link><span aria-hidden> / </span>
          <Link href={retour} className="hover:underline">{cours.version.titre}</Link><span aria-hidden> / </span>{unite.titre}
        </nav>
        <EnTetePage titre={unite.titre} description={[t.catalogue.types[unite.type], v.unite.dansSection(section.titre)].join(", ")} />
        {!edition && <p className="mt-2 text-sm text-ink-2">{v.etapes[cours.version.etat]}</p>}
      </div>

      <Panneau aria-labelledby="titre-contenu" className="space-y-4">
        <TitrePanneau id="titre-contenu">{v.contenu.titre}</TitrePanneau>
        {!contenu && <p className="text-sm text-ink-2">{v.contenu.aucun}</p>}
        {contenu?.fichierId && (
          <div className="space-y-1 text-sm">
            <p>{v.contenu.fichierPresent}</p>
            {fichier && <a href={fichier} target="_blank" rel="noopener noreferrer" className={ouvrir}>{v.contenu.ouvrir}<ExternalLink className="size-4" aria-hidden /></a>}
            {fichier && <p className="text-xs text-ink-2">{v.contenu.lienTemporaire}</p>}
          </div>
        )}
        {!edition && contenu?.texte && <div className="whitespace-pre-line leading-relaxed">{contenu.texte}</div>}
        {lien && <a href={lien} target="_blank" rel="noopener noreferrer nofollow" className={`${ouvrir} break-all text-sm`}>{lien}<ExternalLink className="size-4 shrink-0" aria-hidden /></a>}
        {edition && (unite.type === "VIDEO" || unite.type === "AUDIO" || unite.type === "DOCUMENT"
          ? <DepotFichier coursId={cours.id} uniteId={unite.id} type={unite.type} rempli={Boolean(contenu)} />
          : <FormulaireContenu coursId={cours.id} uniteId={unite.id} type={unite.type} texte={contenu?.texte ?? ""} url={contenu?.url ?? ""} />)}
        {edition && contenu && <div className="border-t border-line pt-4"><BoutonRetirerContenu coursId={cours.id} uniteId={unite.id} /></div>}
      </Panneau>

      {edition && (
        <Panneau className="space-y-6">
          <FormulaireUnite key={`${unite.type}-${Boolean(contenu)}`} coursId={cours.id} unite={{ ...description, rempli: Boolean(contenu) }} />
          <div className="border-t border-line pt-4"><BoutonSupprimerUnite coursId={cours.id} uniteId={unite.id} /></div>
        </Panneau>
      )}
      <Link href={retour} className="inline-block text-sm font-semibold text-indigo hover:underline">{v.unite.retour}</Link>
    </div>
  );
}
