import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, CircleCheck, CircleDashed, Layers } from "lucide-react";
import { EnTetePage, EtatVide, Panneau, TitrePanneau } from "@/components/commun/elements";
import { Etat, Pastille } from "@/components/commun/statut";
import { decisionsDe, lireCours } from "@/features/vendeur/api-vendeur";
import {
  BoutonNouvelleVersion, BoutonSoumettre, FormulaireDescriptif, FormulaireDiffusion, FormulaireNouvelleUnite, FormulaireSection,
  EnTeteSection, LigneUnite, PlacerUnite
} from "@/features/vendeur/formulaires";
import { lirePage } from "@/features/vendeur/refus";
import { diffusionModifiable, elementsManquants, modifiable, peutEvoluer, planOrdonne, type Manque } from "@/features/vendeur/regles";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";
import { exigerConnexion } from "@/session/serveur";

export const metadata: Metadata = { title: "Mon cours", robots: { index: false } };

/**
 * Un cours vu par son auteur (CU36) : état de la dernière version, descriptif, plan, soumission et
 * historique de la revue. En brouillon ou refusé, tout se modifie ; en revue ou publié, la version
 * est figée. Cours d'un autre auteur ou inconnu : 404.
 */
export default async function PageCours({ params }: { params: Promise<{ coursId: string }> }) {
  const { coursId } = await params;
  const adresse = `/vendeur/cours/${encodeURIComponent(coursId)}`;
  await exigerConnexion(adresse);
  const [cours, historique] = await lirePage(adresse, Promise.all([lireCours(coursId), decisionsDe(coursId)]));
  const t = await traductions();
  const v = t.vendeur;
  const formatDate = dateSelon(await langueCourante());
  const { version } = cours;
  const edition = modifiable(version.etat);
  const sections = planOrdonne(version);
  const manques = elementsManquants({ ...version, sections });
  const dire = (m: Manque) => {
    if (m.type === "sectionVide") return v.soumission.manque.sectionVide(m.titre);
    if (m.type === "contenu") return <Link href={`${adresse}/unites/${m.uniteId}`} className="text-indigo hover:underline">{v.soumission.manque.contenu(m.titre)}</Link>;
    return v.soumission.manque[m.type];
  };
  const details = [version.categorie, version.niveau ? t.catalogue.niveaux[version.niveau] : null, t.catalogue.langues[version.langue] ?? version.langue].filter(Boolean).join(" · ");

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pt-8 sm:px-6">
      <div>
        <nav aria-label={v.fil} className="mb-4 text-sm text-ink-2">
          <Link href="/vendeur/cours" className="hover:underline">{v.titre}</Link><span aria-hidden> / </span>{version.titre}
        </nav>
        <EnTetePage titre={version.titre} description={[v.diffusions[cours.diffusion], v.version(version.numero)].join(", ")}
          actions={<><Etat etat={version.etat} libelle={v.etats[version.etat]} />{peutEvoluer(version.etat) && <BoutonNouvelleVersion coursId={cours.id} />}</>} />
        <div className="mt-3 space-y-2">
          <p className="text-sm text-ink-2">{v.etapes[version.etat]}</p>
          {version.motifDecision && <p className="text-sm font-medium">{v.motif(version.motifDecision)}</p>}
          {version.etat === "PUBLIE" && <Link href={`/formations/${cours.id}`} className="text-sm font-semibold text-indigo hover:underline">{v.voirFiche}</Link>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="min-w-0 space-y-6">
          {edition ? (
            <Panneau className="space-y-6">
              <FormulaireDescriptif coursId={cours.id} version={version} />
              {diffusionModifiable(version) && <div className="border-t border-line pt-5"><FormulaireDiffusion coursId={cours.id} diffusion={cours.diffusion} /></div>}
              {cours.diffusion === "PUBLIC_PAYANT" && <p className="text-sm text-ink-2">{v.prix}</p>}
            </Panneau>
          ) : (
            <Panneau aria-labelledby="titre-descriptif">
              <TitrePanneau id="titre-descriptif">{v.descriptif.titre}</TitrePanneau>
              <p className="text-sm text-ink-2">{details}</p>
              {version.description && <p className="mt-3 whitespace-pre-line">{version.description}</p>}
            </Panneau>
          )}

          <section aria-labelledby="titre-plan" className="space-y-4">
            <h2 id="titre-plan" className="font-heading text-lg font-semibold">
              {v.plan.titre}<span className="ml-2 text-sm font-normal text-ink-2">{t.catalogue.sectionsEtUnites(sections.length, sections.reduce((n, s) => n + s.unites.length, 0))}</span>
            </h2>
            {sections.length === 0 && <EtatVide icone={Layers} titre={v.plan.aucuneSection}>{v.plan.aucuneSectionDetail}</EtatVide>}
            <ol className="space-y-4">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <Panneau as="article" aria-label={s.titre} className="space-y-3 p-5">
                    {edition
                      ? <EnTeteSection coursId={cours.id} section={{ id: s.id, titre: s.titre }} rang={i + 1} total={sections.length} unites={s.unites.length} />
                      : <div><p className="text-sm font-semibold text-ink-2">{v.plan.rang(i + 1)}</p><h3 className="font-semibold">{s.titre}</h3></div>}
                    {s.unites.length === 0
                      ? <p className="text-sm text-ink-2">{v.plan.aucuneUnite}</p>
                      : (
                        <ol className="space-y-2">
                          {s.unites.map(({ contenu, ...u }, j) => {
                            const etatContenu = (
                              <Link href={`${adresse}/unites/${u.id}`} aria-label={v.plan.contenuDe(u.titre, Boolean(contenu))} className="inline-flex items-center gap-0.5 rounded-full text-ink-2 hover:text-indigo hover:underline">
                                {contenu
                                  ? <Pastille ton="kola" icone={CircleCheck}>{v.plan.contenuDepose}</Pastille>
                                  : <Pastille ton="ochre" icone={CircleDashed}>{v.plan.contenuManquant}</Pastille>}
                                <ChevronRight className="size-4" aria-hidden />
                              </Link>
                            );
                            return (
                              <li key={u.id} className="rounded-[var(--radius)] border border-line p-3 text-sm">
                                {edition ? (
                                  <LigneUnite coursId={cours.id} unite={{ ...u, rempli: Boolean(contenu) }} contenu={etatContenu}>
                                    <PlacerUnite coursId={cours.id} unite={{ id: u.id, titre: u.titre }} section={s.id} rang={j + 1} total={s.unites.length}
                                      precedente={i > 0 ? { id: sections[i - 1].id, taille: sections[i - 1].unites.length } : undefined}
                                      suivante={i + 1 < sections.length ? { id: sections[i + 1].id } : undefined} />
                                  </LigneUnite>
                                ) : (
                                  <div className="flex flex-wrap items-center gap-3">
                                    <span className="min-w-0 flex-1">
                                      <Link href={`${adresse}/unites/${u.id}`} className="font-medium hover:underline">{u.titre}</Link>
                                      <span className="text-ink-2">, {[t.catalogue.types[u.type], u.obligatoire ? null : t.catalogue.facultative, u.apercu ? t.catalogue.apercuLibre.toLowerCase() : null].filter(Boolean).join(", ")}</span>
                                    </span>
                                    {etatContenu}
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    {edition && <FormulaireNouvelleUnite coursId={cours.id} section={s} />}
                  </Panneau>
                </li>
              ))}
            </ol>
            {edition && <Panneau className="p-5"><FormulaireSection coursId={cours.id} /></Panneau>}
          </section>
        </div>

        <aside aria-label={v.suivi} className="space-y-6 lg:sticky lg:top-24 lg:h-fit">
          {edition && (
            <Panneau aria-labelledby="titre-soumission">
              <TitrePanneau id="titre-soumission">{v.soumission.titre}</TitrePanneau>
              {manques.length > 0 ? (
                <div className="text-sm">
                  <p>{v.soumission.manques}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
                    {manques.map((m, i) => <li key={i}>{dire(m)}</li>)}
                  </ul>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-ink-2">{v.soumission.pret}</p>
                  <BoutonSoumettre coursId={cours.id} />
                </div>
              )}
            </Panneau>
          )}

          {historique.elements.length > 0 && (
            <Panneau aria-labelledby="titre-historique">
              <TitrePanneau id="titre-historique">{v.historique.titre}</TitrePanneau>
              <ol className="space-y-3 text-sm">
                {historique.elements.map((d, i) => (
                  <li key={i}>
                    <span className="font-medium">{v.historique.decisions[d.decision]}</span>
                    <span className="text-ink-2">, {v.historique.ligne(d.version, formatDate(d.decideLe))}</span>
                    {d.motif && <p className="text-ink-2">{v.motif(d.motif)}</p>}
                  </li>
                ))}
              </ol>
            </Panneau>
          )}
        </aside>
      </div>
    </div>
  );
}
