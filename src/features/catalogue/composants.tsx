import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Pastille } from "@/components/commun/statut";
import type { Dictionnaire } from "@/i18n/dictionnaires";
import { montant } from "@/lib/format";
import type { Formation } from "./api-catalogue";
import { adresseRecherche, prixAffiche, type Recherche } from "./regles";

type T = Dictionnaire["catalogue"];

/** Une formation dans une liste : la carte entière mène à sa fiche. */
export function CarteFormation({ f, t, formatDate }: { f: Formation; t: T; formatDate: (iso: string) => string }) {
  const details = [f.categorie, f.niveau ? t.niveaux[f.niveau] : null, t.langues[f.langue] ?? f.langue].filter(Boolean).join(" · ");
  return (
    <article className="relative flex h-full flex-col rounded-[var(--radius-sheet)] border border-line bg-surface p-5 hover:border-indigo">
      <div className="flex flex-wrap items-center gap-2">
        {f.diffusion === "PUBLIC_GRATUIT"
          ? <Pastille ton="kola">{t.diffusions.PUBLIC_GRATUIT}</Pastille>
          : <Pastille ton="neutre">{t.diffusions.PUBLIC_PAYANT}</Pastille>}
      </div>
      <h3 className="mt-3 font-heading text-lg font-semibold leading-snug">
        <Link href={`/formations/${f.id}`} className="after:absolute after:inset-0">{f.titre}</Link>
      </h3>
      <p className="mt-2 line-clamp-3 text-sm text-ink-2">{f.description}</p>
      <p className="mt-auto pt-4 text-xs text-ink-2">{details}</p>
      <p className="mt-1 text-xs text-ink-2">{t.publieeLe(formatDate(f.publieeLe))}</p>
    </article>
  );
}

/** Prix d'une formation : gratuit, prix du cours complet (vente.yaml), ou pas encore en vente. */
export function PrixFormation({ diffusion, offre, t }: { diffusion: string; offre: { enVente: boolean; prixComplet?: number | null } | null; t: T }) {
  const prix = prixAffiche(diffusion, offre);
  if (prix.type === "gratuit") return <p className="font-heading text-3xl font-semibold text-kola">{t.gratuit}</p>;
  if (prix.type === "prix") {
    return (
      <div>
        <p className="text-sm text-ink-2">{t.prixComplet}</p>
        <p className="font-heading text-3xl font-semibold tabular">{montant(prix.montant)}</p>
      </div>
    );
  }
  return (
    <div>
      <p className="font-heading text-lg font-semibold">{t.pasEnVente}</p>
      <p className="text-sm text-ink-2">{t.pasEnVenteDetail}</p>
    </div>
  );
}

/** Pages précédente et suivante, en liens : la recherche reste dans l'adresse. */
export function Pagination({ r, pages, t }: { r: Recherche; pages: number; t: T }) {
  if (pages <= 1) return null;
  const lien = "inline-flex h-10 items-center gap-1 rounded-full border border-line px-4 text-sm font-semibold hover:border-indigo";
  return (
    <nav aria-label={t.pagination} className="mt-8 flex flex-wrap items-center justify-center gap-3">
      {r.page > 0 && <Link href={adresseRecherche(r, { page: r.page - 1 })} className={lien} rel="prev"><ChevronLeft className="size-4" aria-hidden />{t.precedente}</Link>}
      <span className="text-sm text-ink-2" aria-current="page">{t.pageSur(r.page + 1, pages)}</span>
      {r.page + 1 < pages && <Link href={adresseRecherche(r, { page: r.page + 1 })} className={lien} rel="next">{t.suivante}<ChevronRight className="size-4" aria-hidden /></Link>}
    </nav>
  );
}
