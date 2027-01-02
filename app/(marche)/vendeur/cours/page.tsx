import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";
import { EnTetePage, EtatVide, Panneau } from "@/components/commun/elements";
import { Etat } from "@/components/commun/statut";
import { mesCours } from "@/features/vendeur/api-vendeur";
import { FiltreListe, PagesListe } from "@/features/vendeur/composants";
import { lirePage } from "@/features/vendeur/refus";
import { ETATS_VERSION, adresseListe, lireFiltreCours } from "@/features/vendeur/regles";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";
import { exigerConnexion } from "@/session/serveur";

export const metadata: Metadata = { title: "Mes cours", robots: { index: false } };

const CHEMIN = "/vendeur/cours";

/** Cours publics de l'auteur connecté, chacun avec l'état de sa dernière version (maquette, « Mes cours » de l'espace vendeur). */
export default async function MesCours({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filtre = lireFiltreCours(await searchParams);
  const adresse = adresseListe(CHEMIN, { etat: filtre.etat }, filtre.page);
  await exigerConnexion(adresse);
  const liste = await lirePage(adresse, mesCours(filtre));
  const t = await traductions();
  const v = t.vendeur;
  const formatDate = dateSelon(await langueCourante());

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pt-10 sm:px-6">
      <EnTetePage titre={v.titre} description={v.description}
        actions={<Link href={`${CHEMIN}/nouveau`} className="inline-flex h-11 items-center gap-2 rounded-full bg-saffron px-5 font-heading font-semibold text-on-saffron hover:bg-saffron-hover"><Plus className="size-4" aria-hidden />{v.creation.titre}</Link>} />
      <section aria-label={v.titre} className="space-y-4">
        <FiltreListe chemin={CHEMIN} libelle={v.filtrer} t={t.catalogue}
          filtres={[{ nom: "etat", libelle: v.etat, tous: v.tous, valeur: filtre.etat, options: ETATS_VERSION.map(e => [e, v.etats[e]] as const) }]} />
        {liste.elements.length === 0
          ? <EtatVide icone={BookOpen} titre={filtre.etat ? v.aucunEtat : v.aucun}>{filtre.etat ? null : v.aucunDetail}</EtatVide>
          : (
            <Panneau className="overflow-hidden p-0 sm:p-0">
              <ul className="divide-y divide-line">
                {liste.elements.map(x => (
                  <li key={x.id} className="relative flex flex-col gap-2 px-5 py-4 hover:bg-surface-2 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-semibold"><Link href={`${CHEMIN}/${x.id}`} className="after:absolute after:inset-0">{x.titre}</Link></h2>
                      <p className="text-sm text-ink-2">
                        {[v.diffusions[x.diffusion], v.version(x.version), x.publieeLe ? v.publieLe(formatDate(x.publieeLe)) : x.soumiseLe ? v.soumisLe(formatDate(x.soumiseLe)) : v.creeLe(formatDate(x.creeLe))].join(", ")}
                      </p>
                    </div>
                    <p><Etat etat={x.etat} libelle={v.etats[x.etat]} /></p>
                    {/* Toute la ligne ouvre le cours : le libellé n'est qu'un repère visuel. */}
                    <span aria-hidden className="text-sm font-semibold text-saffron-ink sm:w-40 sm:text-right">{x.etat === "REFUSE" ? v.ouvrir.refuse : v.ouvrir.autre}</span>
                  </li>
                ))}
              </ul>
            </Panneau>
          )}
        <PagesListe page={liste.page} pages={liste.pages} adresse={p => adresseListe(CHEMIN, { etat: filtre.etat }, p)} t={t.catalogue} />
      </section>
    </div>
  );
}
