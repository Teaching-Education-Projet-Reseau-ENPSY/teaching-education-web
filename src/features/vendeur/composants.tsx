import Form from "next/form";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Dictionnaire } from "@/i18n/dictionnaires";

/** Filtres d'une liste, présentés comme ceux du catalogue. Le choix est dans l'adresse, qui se partage et se recharge. */
export function FiltreListe({ chemin, libelle, filtres, t }: {
  chemin: string; libelle: string; t: Dictionnaire["catalogue"];
  filtres: { nom: string; libelle: string; tous: string; valeur?: string; options: readonly (readonly [string, string])[] }[];
}) {
  return (
    <Form action={chemin} aria-label={libelle} className="flex flex-wrap items-end gap-3">
      {filtres.map(f => (
        <label key={f.nom} className="flex flex-col gap-1 text-xs font-semibold text-ink-2">
          {f.libelle}
          <select key={f.valeur} name={f.nom} defaultValue={f.valeur ?? ""} className="h-10 min-w-36 rounded-[var(--radius)] border border-line bg-surface px-3 text-sm text-ink">
            <option value="">{f.tous}</option>
            {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      ))}
      <button type="submit" className="h-10 rounded-full border border-line px-5 text-sm font-semibold hover:border-indigo">{t.filtrer}</button>
      {filtres.some(f => f.valeur) && <Link href={chemin} className="h-10 px-3 text-sm font-semibold leading-10 text-indigo hover:underline">{t.effacer}</Link>}
    </Form>
  );
}

/** Pages précédente et suivante d'une liste ; mêmes textes que le catalogue. */
export function PagesListe({ page, pages, adresse, t }: { page: number; pages: number; adresse: (page: number) => string; t: Dictionnaire["catalogue"] }) {
  if (pages <= 1) return null;
  const lien = "inline-flex h-10 items-center gap-1 rounded-full border border-line px-4 text-sm font-semibold hover:border-indigo";
  return (
    <nav aria-label={t.pagination} className="flex flex-wrap items-center justify-center gap-3">
      {page > 0 && <Link href={adresse(page - 1)} className={lien} rel="prev"><ChevronLeft className="size-4" aria-hidden />{t.precedente}</Link>}
      <span className="text-sm text-ink-2">{t.pageSur(page + 1, pages)}</span>
      {page + 1 < pages && <Link href={adresse(page + 1)} className={lien} rel="next">{t.suivante}<ChevronRight className="size-4" aria-hidden /></Link>}
    </nav>
  );
}
