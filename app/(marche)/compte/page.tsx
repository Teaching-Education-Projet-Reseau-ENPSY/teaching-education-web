import type { Metadata } from "next";
import { redirect, unstable_rethrow } from "next/navigation";
import { CircleAlert, CircleCheck, Clock, Download, ExternalLink, Hourglass, KeyRound, TimerOff } from "lucide-react";
import { EnTetePage, Panneau, TitrePanneau } from "@/components/commun/elements";
import { Pastille } from "@/components/commun/statut";
import { CONFIRMATION_SUPPRESSION, lireCompte, listerExports, type CompteReponse, type ExportReponse } from "@/features/comptes/api-comptes";
import { ActualisationExport, FormulaireExport } from "@/features/comptes/export";
import { StatutEmail } from "@/features/comptes/profil";
import { lireRefusExport, tailleLisible } from "@/features/comptes/regles";
import { FormulaireSuppression } from "@/features/comptes/suppression";
import { langueCourante, traductions } from "@/i18n/serveur";
import { ErreurKernel } from "@/kernel/server/kernelServeur";
import { adresseCompteYowyob } from "@/session/compte-yowyob";
import { profilCourant, type Profil } from "@/session/profil";

export const metadata: Metadata = { title: "Mon profil", robots: { index: false } };

/**
 * Profil du compte connecté (public ou campus). Le Kernel ne permet pas de modifier le nom ni le
 * prénom : l'identité est affichée en lecture seule. Mot de passe, double authentification et
 * vérification de l'e-mail se gèrent sur YowAuth (SSO Yowyob), jamais dans notre application.
 */
const ETATS_EXPORT = {
  EN_PREPARATION: { ton: "ochre", icone: Hourglass },
  PRET: { ton: "kola", icone: CircleCheck },
  ECHEC: { ton: "hibiscus", icone: CircleAlert },
  EXPIRE: { ton: "neutre", icone: TimerOff }
} as const;

export default async function PageProfil({ searchParams }: { searchParams: Promise<{ export?: string | string[] }> }) {
  let profil: Profil | null;
  try {
    profil = await profilCourant();
  } catch (e) {
    if (e instanceof ErreurKernel && e.status === 401) redirect("/connexion?suite=/compte");
    throw e;
  }
  if (!profil) redirect("/connexion?suite=/compte");

  // Suppression réservée aux comptes publics : un compte campus (403 COMPTE_CAMPUS) ou une API
  // injoignable n'affichent pas le panneau. Compte supprimé ou suspendu : appelApi ferme la session.
  let compte: CompteReponse | null = null;
  try {
    compte = await lireCompte();
  } catch (e) {
    unstable_rethrow(e);
  }
  // Export des données (CU02, étapes 3-4), comptes publics seulement. Liste indisponible : le
  // bouton reste proposé.
  let exports: ExportReponse[] | null = null;
  if (compte) {
    try {
      exports = (await listerExports()).elements;
    } catch (e) {
      unstable_rethrow(e);
    }
  }
  const refusExport = lireRefusExport((await searchParams).export);

  const t = await traductions();
  const p = t.comptes.profil;
  const s = t.comptes.suppression;
  const x = t.comptes.export;
  const langue = await langueCourante();
  const formatDate = new Intl.DateTimeFormat(langue === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const formatHeure = new Intl.DateTimeFormat(langue === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const compteYowyob = adresseCompteYowyob();
  // Lien vers la page « Mon compte » de Yowyob, ouverte dans un nouvel onglet.
  const lienYowyob = (classe: string) => compteYowyob && (
    <a href={compteYowyob} target="_blank" rel="noopener noreferrer" className={classe}>
      {p.compteYowyob} <ExternalLink className="size-4" aria-hidden /><span className="sr-only"> {p.nouvelOnglet}</span>
    </a>
  );
  const valeur = (v?: string | null) => v?.trim() || <span className="text-ink-2">{p.nonRenseigne}</span>;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <EnTetePage titre={p.titre} description={p.description} />
      <Panneau aria-labelledby="titre-identite">
        <TitrePanneau id="titre-identite">{p.identite}</TitrePanneau>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <div><dt className="text-sm text-ink-2">{p.prenom}</dt><dd className="font-medium">{valeur(profil.firstName)}</dd></div>
          <div><dt className="text-sm text-ink-2">{p.nom}</dt><dd className="font-medium">{valeur(profil.lastName)}</dd></div>
          <div className="sm:col-span-2">
            <dt className="text-sm text-ink-2">{p.email}</dt>
            <dd className="space-y-2">
              <p className="font-medium">{valeur(profil.email)}</p>
              {profil.email && <StatutEmail verifie={profil.emailVerified === true} p={p} />}
            </dd>
          </div>
          {profil.username && profil.username !== profil.email && (
            <div><dt className="text-sm text-ink-2">{p.identifiant}</dt><dd className="font-medium">{profil.username}</dd></div>
          )}
        </dl>
      </Panneau>
      <Panneau aria-labelledby="titre-securite">
        <TitrePanneau id="titre-securite">{p.securite}</TitrePanneau>
        <div className="space-y-3">
          <p className="flex gap-3 text-sm text-ink-2"><KeyRound className="mt-0.5 size-5 shrink-0 text-indigo" aria-hidden /> {p.securiteYowauth}</p>
          {compteYowyob && (
            <div className="space-y-1 pl-8">
              {lienYowyob("inline-flex items-center gap-1.5 text-sm font-semibold text-indigo underline-offset-4 hover:underline")}
              <p className="text-xs text-ink-2">{p.compteYowyobDetail}</p>
            </div>
          )}
        </div>
      </Panneau>
      {compte && (
        <Panneau id="mes-donnees" aria-labelledby="titre-export">
          <TitrePanneau id="titre-export">{x.titre}</TitrePanneau>
          <div className="space-y-4">
            <p className="text-sm text-ink-2">{x.description}</p>
            <p className="text-sm text-ink-2">{x.yowauth}</p>
            {refusExport && <p role="alert" className="text-sm text-hibiscus">{x.refus[refusExport]}</p>}
            <FormulaireExport />
            {exports && (
              <section aria-labelledby="titre-historique-export" className="space-y-2">
                <h3 id="titre-historique-export" className="text-sm font-semibold">{x.historique}</h3>
                {exports.length === 0 ? (
                  <p className="text-sm text-ink-2">{x.aucune}</p>
                ) : (
                  <ul className="divide-y divide-line rounded-lg border border-line">
                    {exports.map(e => {
                      const demande = formatHeure.format(new Date(e.demandeLe));
                      const style = ETATS_EXPORT[e.etat];
                      return (
                        <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                          <div className="space-y-1">
                            <Pastille ton={style.ton} icone={style.icone}>{x.etats[e.etat]}</Pastille>
                            <p className="text-sm">{x.demandeLe(demande)}</p>
                            {e.etat === "PRET" && e.disponibleJusquAu && (
                              <p className="text-xs text-ink-2">
                                {x.disponibleJusquAu(formatDate.format(new Date(e.disponibleJusquAu)))}
                                {e.tailleOctets != null && ` · ${tailleLisible(e.tailleOctets, langue)}`}
                              </p>
                            )}
                            {e.etat === "ECHEC" && <p className="text-xs text-ink-2">{x.aideEchec}</p>}
                          </div>
                          {e.etat === "PRET" && (
                            <a href={`/compte/exports/${e.id}/archive`} aria-label={x.telechargerAria(demande)}
                              className="inline-flex h-10 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold hover:bg-surface-2">
                              <Download className="size-4" aria-hidden /> {x.telecharger}
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}
            {exports?.some(e => e.etat === "EN_PREPARATION") && <ActualisationExport />}
          </div>
        </Panneau>
      )}
      {compte && (
        <Panneau aria-labelledby="titre-suppression">
          <TitrePanneau id="titre-suppression">{s.titre}</TitrePanneau>
          {compte.suppression?.etat === "DIFFEREE" ? (
            <div className="space-y-2">
              <Pastille ton="ochre" icone={Clock}>{s.differeeEtat}</Pastille>
              <p className="text-sm text-ink-2">{s.differee(formatDate.format(new Date(compte.suppression.demandeeLe)))}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-ink-2">{s.description}</p>
              {compteYowyob && (
                <p className="text-sm text-ink-2">
                  {s.perimetre} {lienYowyob("inline-flex items-center gap-1 font-semibold text-indigo underline underline-offset-4")}.
                </p>
              )}
              <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">{s.consequences.map(c => <li key={c}>{c}</li>)}</ul>
              <FormulaireSuppression motConfirmation={CONFIRMATION_SUPPRESSION} />
            </div>
          )}
        </Panneau>
      )}
    </div>
  );
}
