import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { BadgeCheck, Ban, Download, Fingerprint, SearchX, ShieldAlert, ShieldCheck, WifiOff } from "lucide-react";
import { ErreurAppelApi } from "@/api/erreurs";
import { Panneau, TitrePanneau } from "@/components/commun/elements";
import { Pastille } from "@/components/commun/statut";
import { verifierDocument, type Verification } from "@/features/certification/api-verification";
import { ApercuDocument } from "@/features/certification/apercu-document";
import { codeLisible, normaliserCode, verdict } from "@/features/certification/regles";
import { ComparaisonFichier, FormulaireVerification } from "@/features/certification/verification";
import { langueCourante, traductions } from "@/i18n/serveur";
import { dateSelon } from "@/lib/format";

// La page montre un nom : elle s'ouvre par son lien, mais n'entre pas dans les moteurs de recherche.
export const metadata: Metadata = { title: "Vérifier un document", robots: { index: false } };

// Classes écrites en entier : Tailwind ne voit pas les noms composés.
const VERT = { cadre: "border-kola bg-kola-soft", texte: "text-kola", icone: ShieldCheck };
const OCRE = { cadre: "border-ochre bg-ochre-soft", texte: "text-ochre", icone: ShieldAlert };
const ROUGE = { cadre: "border-hibiscus bg-hibiscus-soft", texte: "text-hibiscus", icone: ShieldAlert };
const STYLES = { valide: VERT, emetteurSuspendu: OCRE, emetteurRevoque: OCRE, altere: ROUGE, revoque: ROUGE } as const;

const TONS_EMETTEUR = { VERIFIEE: "kola", SUSPENDUE: "ochre", REVOQUEE: "hibiscus", INCONNUE: "neutre" } as const;

/**
 * CU40, étapes 2 et 3, présentées comme la maquette (bandeau de résultat, grille, aperçu) : titulaire, formation, date, émetteur, statut du document, état de l'émetteur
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
    const Icone = panne ? WifiOff : SearchX;
    return (
      <div className="mx-auto max-w-2xl space-y-8 px-4 py-14 sm:px-6">
        <div className="rounded-[var(--radius-sheet)] border border-line bg-surface p-6 sm:p-8">
          <Icone className="size-10 text-ink-2" aria-hidden />
          <h1 className="mt-4 text-2xl font-semibold">{panne ? v.indisponible : v.inconnu}</h1>
          <p className="mt-2 text-ink-2">{panne ? v.indisponibleDetail : v.inconnuDetail}</p>
        </div>
        <FormulaireVerification code={saisi.slice(0, 60)} />
      </div>
    );
  }

  const resultat = verdict(d);
  const style = STYLES[resultat];
  const formatDate = dateSelon(langue);
  const note = (n: number) => new Intl.NumberFormat(langue === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 2 }).format(n);
  const formation = d.formationTitre && (d.version ? v.formationVersion(d.formationTitre, d.version) : d.formationTitre);
  const moyenne = d.moyenne != null ? (d.seuil != null ? v.moyenneEtSeuil(note(d.moyenne), note(d.seuil)) : `${note(d.moyenne)} / 20`) : null;
  const precision = "block text-xs font-normal text-ink-2";
  const lignes: [string, React.ReactNode][] = [];
  if (d.titulaireNom) lignes.push([v.titulaire, <>{d.titulaireNom}{d.origineNom && <span className={precision}>{v.nomDeclare}</span>}</>]);
  if (formation) lignes.push([v.formation, formation]);
  if (d.emisLe) lignes.push([v.delivreLe, formatDate(d.emisLe)]);
  if (moyenne) lignes.push([v.moyenne, moyenne]);
  lignes.push([v.document, v.types[d.type]]);
  lignes.push([v.statut, d.etat === "VALIDE"
    ? <Pastille ton="kola" icone={BadgeCheck}>{v.etats.VALIDE}</Pastille>
    : <Pastille ton="hibiscus" icone={Ban}>{v.etats.REVOQUE}</Pastille>]);
  if (d.revoqueLe) lignes.push([v.revoqueLe, formatDate(d.revoqueLe)]);
  lignes.push([v.emetteur, <span key="id" className="break-all font-mono text-sm">{d.institutionId}</span>]);
  lignes.push([v.etatEmetteur, (
    <>
      <Pastille ton={TONS_EMETTEUR[d.etatEmetteur]}>{v.etatsEmetteur[d.etatEmetteur]}</Pastille>
      {d.etatEmetteurALEmission && d.etatEmetteurALEmission !== d.etatEmetteur
        && <span className={`mt-1 ${precision}`}>{v.etatALEmission(v.etatsEmetteur[d.etatEmetteurALEmission])}</span>}
    </>
  )]);
  if (d.integrite) lignes.push([v.integrite, (
    <span key="integrite" className="flex items-center gap-2">
      <Fingerprint className={`size-4 shrink-0 ${d.integrite === "INTACTE" ? "text-kola" : "text-hibiscus"}`} aria-hidden />{v.integrites[d.integrite]}
    </span>
  )]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
      <section aria-label={v.resultat} className="space-y-6">
        <div className={`flex items-start gap-4 rounded-[var(--radius-sheet)] border-2 p-6 sm:p-8 ${style.cadre}`}>
          <style.icone className={`size-12 shrink-0 ${style.texte}`} aria-hidden />
          <div className="min-w-0">
            <h1 className={`text-2xl font-semibold sm:text-3xl ${style.texte}`}>{v.verdicts[resultat].titre}</h1>
            <p className="mt-2">{v.verdicts[resultat].detail}</p>
            <p className="mt-2 text-sm">{v.champCode} <span className="font-heading font-semibold tracking-wide">{codeLisible(code)}</span></p>
          </div>
        </div>
        {/* Une dernière case seule prend toute la largeur, pour ne pas laisser de trou dans la grille. */}
        <dl className="grid gap-px overflow-hidden rounded-[var(--radius-sheet)] border border-line bg-line sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2">
          {lignes.map(([terme, valeur]) => (
            <div key={terme} className="bg-surface p-4"><dt className="text-sm text-ink-2">{terme}</dt><dd className="mt-0.5 font-semibold">{valeur}</dd></div>
          ))}
        </dl>
      </section>
      {/* Contenu altéré : l'aperçu montrerait des données auxquelles on demande de ne pas se fier. */}
      {resultat !== "altere" && d.titulaireNom && formation && d.emisLe && (
        <section aria-labelledby="titre-apercu" className="pt-4">
          <h2 id="titre-apercu" className="text-lg font-semibold">{v.apercu.titre}</h2>
          <p className="mt-1 mb-3 text-sm text-ink-2">{v.apercu.aide}</p>
          <ApercuDocument t={v} formatDate={formatDate}
            d={{ code, type: d.type, titulaireNom: d.titulaireNom, formation, mention: moyenne ? `${v.moyenne} ${moyenne}` : undefined, emisLe: d.emisLe, institutionId: d.institutionId }} />
        </section>
      )}
      {d.etat === "VALIDE" && (
        <>
          <a href={`/verifier/${codeLisible(code)}/pdf`} className="inline-flex h-11 items-center gap-2 rounded-full bg-indigo px-5 font-heading font-semibold text-on-indigo hover:bg-indigo-hover">
            <Download className="size-4" aria-hidden />{v.telecharger}
          </a>
          <Panneau aria-labelledby="titre-comparaison">
            <TitrePanneau id="titre-comparaison">{v.comparer}</TitrePanneau>
            <ComparaisonFichier code={code} />
          </Panneau>
        </>
      )}
      <p><Link href="/verifier" className="text-sm font-semibold text-indigo hover:underline">{v.autre}</Link></p>
    </div>
  );
}
