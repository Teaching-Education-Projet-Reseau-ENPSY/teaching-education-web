import type { Metadata } from "next";
import Link from "next/link";
import { EnTetePage, Panneau } from "@/components/commun/elements";
import { FormulaireNouveauCours } from "@/features/vendeur/formulaires";
import { traductions } from "@/i18n/serveur";
import { exigerConnexion } from "@/session/serveur";

export const metadata: Metadata = { title: "Créer un cours", robots: { index: false } };

/** Nouveau cours : le titre suffit ; le plan se construit ensuite sur la page du cours. */
export default async function NouveauCours() {
  await exigerConnexion("/vendeur/cours/nouveau");
  const v = (await traductions()).vendeur;
  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
      <nav aria-label={v.fil} className="mb-4 text-sm text-ink-2">
        <Link href="/vendeur/cours" className="hover:underline">{v.titre}</Link><span aria-hidden> / </span>{v.creation.titre}
      </nav>
      <EnTetePage titre={v.creation.titre} description={v.creation.aide} />
      <Panneau className="mt-8"><FormulaireNouveauCours /></Panneau>
    </div>
  );
}
