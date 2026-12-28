import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Lock } from "lucide-react";
import { Surtitre, Vagues } from "@/components/marque/vagues";
import { categories as lireCategories, rechercher, type Formation } from "@/features/catalogue/api-catalogue";
import { CarteFormation } from "@/features/catalogue/composants";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";

/**
 * Accueil du marché : le hero de la maquette, puis les formations récentes et les catégories du
 * catalogue public (CU26). Si le catalogue ne répond pas, l'accueil reste affiché sans ces sections.
 */
export default async function Accueil() {
  const t = await traductions();
  const a = t.accueil;
  const c = t.catalogue;
  let recentes: Formation[] = [];
  let categories: { categorie: string; formations: number }[] = [];
  try {
    const [page, liste] = await Promise.all([rechercher({ page: 0 }, 6), lireCategories()]);
    recentes = page.elements;
    categories = liste.slice(0, 8);
  } catch (e) {
    unstable_rethrow(e);
  }
  const formatDate = dateSelon(await langueCourante());
  return (
    <>
      <section className="relative overflow-hidden bg-band text-white">
        <Vagues />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-28">
          <Surtitre className="text-white">{a.surtitre}</Surtitre>
          <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.15] sm:text-5xl">{a.titre}</h1>
          <p className="mt-6 max-w-xl text-lg text-white/85">{a.description}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/catalogue" className="inline-flex h-12 items-center justify-center rounded-full bg-saffron px-7 font-heading font-semibold text-on-saffron hover:bg-saffron-hover">{a.explorer}</Link>
            <Link href="/campus" className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 font-heading font-semibold text-white hover:bg-white/10">
              <Lock className="size-4" aria-hidden /> {a.monCampus}
            </Link>
          </div>
        </div>
      </section>

      {recentes.length > 0 && (
        <section aria-labelledby="titre-recentes" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="titre-recentes" className="text-3xl font-semibold">{c.recentes}</h2>
              <p className="mt-2 text-ink-2">{c.recentesDescription}</p>
            </div>
            <Link href="/catalogue" className="text-sm font-semibold text-indigo hover:underline">{c.toutVoir}</Link>
          </div>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recentes.map(f => <li key={f.id}><CarteFormation f={f} t={c} formatDate={formatDate} /></li>)}
          </ul>
        </section>
      )}

      {categories.length > 0 && (
        <section aria-labelledby="titre-categories" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
          <h2 id="titre-categories" className="text-2xl font-semibold">{c.parCategorie}</h2>
          <ul className="mt-5 flex flex-wrap gap-3">
            {categories.map(x => (
              <li key={x.categorie}>
                <Link href={`/catalogue?categorie=${encodeURIComponent(x.categorie)}`}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold hover:border-indigo">
                  {x.categorie}<span className="font-normal text-ink-2">{c.formationsDans(x.formations)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
