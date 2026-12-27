import type { Metadata } from "next";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { Eye, FileText, Headphones, Link2, ListChecks, PlayCircle, Type } from "lucide-react";
import { ErreurAppelApi } from "@/api/erreurs";
import { Panneau } from "@/components/commun/elements";
import { Pastille } from "@/components/commun/statut";
import { fiche as lireFiche, offre as lireOffre, type Fiche, type Offre, type TypeUnite } from "@/features/catalogue/api-catalogue";
import { PrixFormation } from "@/features/catalogue/composants";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";

const ICONES: Record<TypeUnite, React.ElementType> = { VIDEO: PlayCircle, AUDIO: Headphones, DOCUMENT: FileText, TEXTE: Type, LIEN: Link2, QUIZ: ListChecks };

async function charger(coursId: string): Promise<Fiche> {
  try {
    return await lireFiche(coursId);
  } catch (e) {
    unstable_rethrow(e);
    // Cours inconnu, de campus, non publié ou retiré : 404, son existence n'est pas révélée.
    if (e instanceof ErreurAppelApi && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ coursId: string }> }): Promise<Metadata> {
  try {
    const f = await lireFiche((await params).coursId);
    return { title: f.titre, description: f.description.slice(0, 160) };
  } catch {
    return { title: "Formation" };
  }
}

/**
 * CU27 : fiche d'une formation publiée. Descriptif et plan (jamais le contenu), prix du module
 * vente. Le prix manquant n'empêche pas d'afficher la fiche.
 */
export default async function PageFormation({ params }: { params: Promise<{ coursId: string }> }) {
  const { coursId } = await params;
  const t = await traductions();
  const c = t.catalogue;
  const f = await charger(coursId);
  let offre: Offre | null = null;
  if (f.diffusion === "PUBLIC_PAYANT") {
    try {
      offre = await lireOffre(coursId);
    } catch (e) {
      unstable_rethrow(e);
      offre = null; // vente indisponible : « prix bientôt disponible »
    }
  }
  const formatDate = dateSelon(await langueCourante());
  const sections = [...f.sections].sort((a, b) => a.ordre - b.ordre);
  const nbUnites = sections.reduce((n, s) => n + s.unites.length, 0);
  const details = [f.categorie, f.niveau ? c.niveaux[f.niveau] : null, c.langues[f.langue] ?? f.langue].filter(Boolean).join(" · ");

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <nav aria-label={c.fil} className="mb-6 text-sm text-ink-2">
        <Link href="/catalogue" className="hover:underline">{t.structure.marche.catalogue}</Link>
        {f.categorie && <><span aria-hidden> / </span><Link href={`/catalogue?categorie=${encodeURIComponent(f.categorie)}`} className="hover:underline">{f.categorie}</Link></>}
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div>
          <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{f.titre}</h1>
          <p className="mt-3 text-sm text-ink-2">{details}</p>
          <p className="mt-5 whitespace-pre-line text-lg text-ink-2">{f.description}</p>
          <p className="mt-4 text-xs text-ink-2">{[c.publieeLe(formatDate(f.publieeLe)), c.version(f.version)].join(", ")}</p>

          <section aria-labelledby="titre-plan" className="mt-10">
            <h2 id="titre-plan" className="font-heading text-xl font-semibold">{c.plan}</h2>
            <p className="mt-1 text-sm text-ink-2">{c.sectionsEtUnites(sections.length, nbUnites)}</p>
            <ol className="mt-5 space-y-4">
              {sections.map(s => (
                <li key={s.id}>
                  <Panneau as="section" aria-label={s.titre} className="p-5">
                    <h3 className="font-semibold">{s.titre}</h3>
                    <ol className="mt-3 divide-y divide-line">
                      {[...s.unites].sort((a, b) => a.ordre - b.ordre).map(u => {
                        const Icone = ICONES[u.type];
                        const infos = [c.types[u.type], u.nombreElements ? c.elements(u.nombreElements) : null, u.obligatoire ? null : c.facultative].filter(Boolean).join(", ");
                        return (
                          <li key={u.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                            <Icone className="size-4 shrink-0 text-indigo" aria-hidden />
                            <span className="min-w-0 flex-1">
                              <span className="font-medium">{u.titre}</span>
                              <span className="text-ink-2">, {infos}</span>
                            </span>
                            {u.apercu && (
                              <Link href={`/formations/${f.id}/apercu/${u.id}`} aria-label={c.voirApercu(u.titre)}
                                className="inline-flex items-center gap-1 rounded-full bg-kola-soft px-2.5 py-1 text-xs font-semibold text-kola hover:underline">
                                <Eye className="size-3.5" aria-hidden />{c.apercuLibre}
                              </Link>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </Panneau>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside aria-label={c.prix} className="lg:sticky lg:top-24 lg:self-start">
          <Panneau className="space-y-4 p-5">
            {f.diffusion === "PUBLIC_GRATUIT" && <Pastille ton="kola">{c.diffusions.PUBLIC_GRATUIT}</Pastille>}
            <PrixFormation diffusion={f.diffusion} offre={offre} t={c} />
            <p className="text-sm text-ink-2">{c.achatBientot}</p>
          </Panneau>
        </aside>
      </div>
    </div>
  );
}
