import type { Metadata } from "next";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ErreurAppelApi } from "@/api/erreurs";
import { EnTetePage, Panneau } from "@/components/commun/elements";
import { apercu as lireApercu, fiche as lireFiche } from "@/features/catalogue/api-catalogue";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Aperçu", robots: { index: false } };

/** Seuls les liens http(s) sont rendus cliquables : jamais javascript: ni data:. */
const lienSur = (url: string | null | undefined) => {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
};

/**
 * RF-VTE-01 : contenu d'une unité proposée en aperçu libre. 404 pour une unité qui n'est pas en
 * aperçu (l'API ne distingue pas). Un fichier arrive par un lien signé de 15 minutes au plus.
 */
export default async function PageApercu({ params }: { params: Promise<{ coursId: string; uniteId: string }> }) {
  const { coursId, uniteId } = await params;
  const t = await traductions();
  const c = t.catalogue;
  let donnees;
  try {
    const [fiche, apercu] = await Promise.all([lireFiche(coursId), lireApercu(coursId, uniteId)]);
    donnees = { fiche, apercu };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }
  const { fiche, apercu } = donnees;
  const url = lienSur(apercu.url);
  const fichier = lienSur(apercu.lienLecture);
  const bouton = "inline-flex h-11 items-center gap-2 rounded-full bg-indigo px-5 font-heading font-semibold text-on-indigo hover:bg-indigo-hover";

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
      <nav aria-label={c.fil} className="mb-6 text-sm text-ink-2">
        <Link href="/catalogue" className="hover:underline">{t.structure.marche.catalogue}</Link>
        <span aria-hidden> / </span>
        <Link href={`/formations/${fiche.id}`} className="hover:underline">{fiche.titre}</Link>
      </nav>
      <EnTetePage titre={apercu.titre} description={<>{c.apercuDe(fiche.titre)}. {c.apercuDescription}</>} />
      <Panneau className="mt-6 space-y-4 p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">{c.types[apercu.type]}</p>
        {apercu.texte && <div className="whitespace-pre-line leading-relaxed">{apercu.texte}</div>}
        {url && <a href={url} target="_blank" rel="noopener noreferrer nofollow" className={bouton}>{c.ouvrirLien}<ExternalLink className="size-4" aria-hidden /></a>}
        {fichier && (
          <div className="space-y-2">
            <a href={fichier} target="_blank" rel="noopener noreferrer" className={bouton}>{c.ouvrirFichier}<ExternalLink className="size-4" aria-hidden /></a>
            <p className="text-xs text-ink-2">{c.lienTemporaire}</p>
          </div>
        )}
        {!apercu.texte && !url && !fichier && <p className="text-sm text-ink-2">{c.apercuVide}</p>}
      </Panneau>
      <Link href={`/formations/${fiche.id}`} className="mt-6 inline-block text-sm font-semibold text-indigo hover:underline">{c.retourFiche}</Link>
    </div>
  );
}
