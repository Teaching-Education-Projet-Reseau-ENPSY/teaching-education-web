import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Search, SearchX, WifiOff } from "lucide-react";
import { EtatVide } from "@/components/commun/elements";
import { Surtitre, Vagues } from "@/components/marque/vagues";
import { categories as lireCategories, rechercher, type PageFormations } from "@/features/catalogue/api-catalogue";
import { chercher } from "@/features/catalogue/actions";
import { CarteFormation, Pagination } from "@/features/catalogue/composants";
import { DIFFUSIONS, LANGUES, NIVEAUX, adresseRecherche, lireRecherche, nombreFiltres } from "@/features/catalogue/regles";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";

export const metadata: Metadata = { title: "Catalogue des formations" };

const champ = "h-10 min-w-36 rounded-[var(--radius)] border border-line bg-surface px-3 text-sm text-ink";

/**
 * CU26 : recherche dans le catalogue public. Tout est dans l'adresse (mots-clés, filtres, page) :
 * un lien se partage. Les formulaires passent par une Server Action qui renvoie vers l'adresse
 * propre ; la page fonctionne aussi sans JavaScript.
 */
export default async function Catalogue({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await traductions();
  const c = t.catalogue;
  const r = lireRecherche(await searchParams);
  const formatDate = dateSelon(await langueCourante());

  let resultats: PageFormations | null = null;
  let categories: { categorie: string; formations: number }[] = [];
  try {
    [resultats, categories] = await Promise.all([rechercher(r), lireCategories()]);
  } catch (e) {
    unstable_rethrow(e); // signaux internes de Next (rendu dynamique), à ne pas avaler
    resultats = null; // API indisponible : on le dit, sans page d'erreur
  }
  const actifs = nombreFiltres(r);
  const choix = (nom: string, libelle: string, tous: string, valeur: string | undefined, options: readonly (readonly [string, string])[]) => (
    <label className="flex flex-col gap-1 text-xs font-semibold text-ink-2">
      {libelle}
      <select name={nom} defaultValue={valeur ?? ""} className={champ}>
        <option value="">{tous}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <section className="relative overflow-hidden bg-band text-white">
        <Vagues />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <Surtitre className="text-white">{t.structure.marche.catalogue}</Surtitre>
          <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-[1.15]">{c.titre}</h1>
          <p className="mt-4 max-w-xl text-white/85">{c.description}</p>
          <form role="search" action={chercher} className="mt-7 flex max-w-xl flex-col gap-3 sm:flex-row">
            <label htmlFor="recherche" className="sr-only">{c.recherche}</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-fixe-ink-2" aria-hidden />
              <input id="recherche" name="q" type="search" defaultValue={r.q ?? ""} maxLength={200} placeholder={c.placeholder}
                className="h-12 w-full rounded-full border-0 bg-qr pl-12 pr-4 text-base text-fixe-ink placeholder:text-fixe-ink-2" />
            </div>
            {/* Les filtres en cours restent appliqués à une nouvelle recherche. */}
            {r.categorie && <input type="hidden" name="categorie" value={r.categorie} />}
            {r.niveau && <input type="hidden" name="niveau" value={r.niveau} />}
            {r.langue && <input type="hidden" name="langue" value={r.langue} />}
            {r.diffusion && <input type="hidden" name="diffusion" value={r.diffusion} />}
            <button type="submit" className="h-12 rounded-full bg-saffron px-7 font-heading font-semibold text-on-saffron hover:bg-saffron-hover">{c.rechercher}</button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <form action={chercher} aria-label={c.filtres} className="flex flex-wrap items-end gap-3 pt-10">
          {r.q && <input type="hidden" name="q" value={r.q} />}
          {choix("categorie", c.categorie, c.toutes, r.categorie, categories.map(x => [x.categorie, `${x.categorie} (${x.formations})`] as const))}
          {choix("niveau", c.niveau, c.tous, r.niveau, NIVEAUX.map(n => [n, c.niveaux[n]] as const))}
          {choix("langue", c.langue, c.toutes, r.langue, LANGUES.map(l => [l, c.langues[l]] as const))}
          {choix("diffusion", c.prix, c.tous, r.diffusion, DIFFUSIONS.map(d => [d, c.diffusions[d]] as const))}
          <button type="submit" className="h-10 rounded-full border border-line px-5 text-sm font-semibold hover:border-indigo">{c.filtrer}</button>
          {actifs > 0 && <Link href={adresseRecherche({ q: r.q, page: 0 })} className="h-10 px-3 text-sm font-semibold leading-10 text-indigo hover:underline">{c.effacer}</Link>}
        </form>

        <section aria-labelledby="titre-resultats" className="mt-6">
          <h2 id="titre-resultats" className="sr-only">{c.titre}</h2>
          {resultats === null ? (
            <EtatVide icone={WifiOff} titre={c.indisponible}>{c.indisponibleDetail}</EtatVide>
          ) : (
            <>
              <p className="mb-4 text-sm text-ink-2" role="status">
                {[c.resultats(resultats.total), r.q ? c.pourRecherche(r.q) : null, actifs > 0 ? c.filtresActifs(actifs) : null].filter(Boolean).join(", ")}
              </p>
              {resultats.elements.length === 0 ? (
                <EtatVide icone={SearchX} titre={c.aucune}
                  action={<Link href="/catalogue" className="inline-flex h-10 items-center rounded-full border border-line px-5 text-sm font-semibold hover:border-indigo">{c.elargir}</Link>}>
                  {c.aucuneDetail}
                </EtatVide>
              ) : (
                <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {resultats.elements.map(f => <li key={f.id}><CarteFormation f={f} t={c} formatDate={formatDate} /></li>)}
                </ul>
              )}
              <Pagination r={r} pages={resultats.pages} t={c} />
            </>
          )}
        </section>
      </div>
    </>
  );
}
