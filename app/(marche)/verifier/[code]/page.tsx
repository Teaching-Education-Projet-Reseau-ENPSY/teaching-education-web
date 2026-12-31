import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { BadgeCheck, Ban, CircleAlert, Download, SearchX, TriangleAlert, WifiOff } from "lucide-react";
import { ErreurAppelApi } from "@/api/erreurs";
import { EnTetePage, EtatVide, Panneau, TitrePanneau } from "@/components/commun/elements";
import { Pastille } from "@/components/commun/statut";
import { verifierDocument, type Verification } from "@/features/certification/api-verification";
import { codeLisible, normaliserCode, verdict } from "@/features/certification/regles";
import { ComparaisonFichier, FormulaireVerification } from "@/features/certification/verification";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";

// La page montre un nom : elle s'ouvre par son lien, mais n'entre pas dans les moteurs de recherche.
export const metadata: Metadata = { title: "Vérifier un document", robots: { index: false } };

const STYLES = {
  valide: { ton: "kola", icone: BadgeCheck },
  emetteurSuspendu: { ton: "ochre", icone: TriangleAlert },
  emetteurRevoque: { ton: "ochre", icone: TriangleAlert },
  altere: { ton: "hibiscus", icone: CircleAlert },
  revoque: { ton: "hibiscus", icone: Ban }
} as const;

const TONS_EMETTEUR = { VERIFIEE: "kola", SUSPENDUE: "ochre", REVOQUEE: "hibiscus", INCONNUE: "neutre" } as const;

/**
 * CU40, étapes 2 et 3 : titulaire, formation, date, émetteur, statut du document, état de l'émetteur
 * et contrôle d'intégrité. Révoqué : statut et date seulement, l'API ne donne plus les données
 * personnelles. Code inconnu : la page le dit et propose d'en saisir un autre.
 */
export default async function DocumentVerifie({ params }: { params: Promise<{ code: string }> }) {
  const { code: brut } = await params;
  const t = await traductions();
  const v = t.verification;
  const langue = await langueCourante();
  let saisi = brut;
  try { saisi = decodeURIComponent(brut); } catch { /* adresse mal encodée : traitée comme inconnue */ }
  const code = normaliserCode(saisi);

  let d: Verification | null = null;
  let panne = false;
  if (code) {
    try {
      d = await verifierDocument(code);
    } catch (e) {
      unstable_rethrow(e);
      panne = !(e instanceof ErreurAppelApi && e.status === 404);
    }
  }

  if (!d || !code) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-10 sm:px-6">
        {panne
          ? <EtatVide icone={WifiOff} titre={v.indisponible} titrePage>{v.indisponibleDetail}</EtatVide>
          : <EtatVide icone={SearchX} titre={v.inconnu} titrePage>{v.inconnuDetail}</EtatVide>}
        <Panneau><FormulaireVerification code={saisi.slice(0, 60)} /></Panneau>
      </div>
    );
  }

  const resultat = verdict(d);
  const style = STYLES[resultat];
  const formatDate = dateSelon(langue);
  const note = (n: number) => new Intl.NumberFormat(langue === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 2 }).format(n);
  const lignes: [string, React.ReactNode][] = [];
  if (d.titulaireNom) lignes.push([v.titulaire, <>{d.titulaireNom}{d.origineNom && <span className="block text-xs font-normal text-ink-2">{v.nomDeclare}</span>}</>]);
  if (d.formationTitre) lignes.push([v.formation, d.version ? v.formationVersion(d.formationTitre, d.version) : d.formationTitre]);
  if (d.moyenne != null) lignes.push([v.moyenne, d.seuil != null ? v.moyenneEtSeuil(note(d.moyenne), note(d.seuil)) : `${note(d.moyenne)} / 20`]);
  if (d.emisLe) lignes.push([v.delivreLe, formatDate(d.emisLe)]);
  if (d.revoqueLe) lignes.push([v.revoqueLe, formatDate(d.revoqueLe)]);
  lignes.push([v.emetteur, (
    <>
      <span className="block break-all font-mono text-sm">{d.institutionId}</span>
      <Pastille ton={TONS_EMETTEUR[d.etatEmetteur]} className="mt-1">{v.etatsEmetteur[d.etatEmetteur]}</Pastille>
      {d.etatEmetteurALEmission && d.etatEmetteurALEmission !== d.etatEmetteur
        && <span className="mt-1 block text-xs font-normal text-ink-2">{v.etatALEmission(v.etatsEmetteur[d.etatEmetteurALEmission])}</span>}
    </>
  )]);
  if (d.integrite) lignes.push([v.integrite, v.integrites[d.integrite]]);

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pt-10 sm:px-6">
      <EnTetePage titre={v.types[d.type]} description={<span className="font-mono">{codeLisible(code)}</span>} />
      <Panneau aria-label={v.resultat} className="space-y-5">
        <div className="space-y-2">
          <Pastille ton={style.ton} icone={style.icone} className="text-sm">{v.verdicts[resultat].titre}</Pastille>
          <p className="text-sm text-ink-2">{v.verdicts[resultat].detail}</p>
        </div>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {lignes.map(([terme, valeur]) => (
            <div key={terme}><dt className="text-sm text-ink-2">{terme}</dt><dd className="font-medium">{valeur}</dd></div>
          ))}
        </dl>
        {d.etat === "VALIDE" && (
          <a href={`/verifier/${codeLisible(code)}/pdf`} className="inline-flex h-11 items-center gap-2 rounded-full bg-indigo px-5 font-heading font-semibold text-on-indigo hover:bg-indigo-hover">
            <Download className="size-4" aria-hidden />{v.telecharger}
          </a>
        )}
      </Panneau>
      {d.etat === "VALIDE" && (
        <Panneau aria-labelledby="titre-comparaison">
          <TitrePanneau id="titre-comparaison">{v.comparer}</TitrePanneau>
          <ComparaisonFichier code={code} />
        </Panneau>
      )}
      <Link href="/verifier" className="inline-block text-sm font-semibold text-indigo hover:underline">{v.autre}</Link>
    </div>
  );
}
