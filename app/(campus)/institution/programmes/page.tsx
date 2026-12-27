import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CloudOff, ShieldX } from "lucide-react";
import { EnTetePage, EtatVide, Panneau } from "@/components/commun/elements";
import { Pastille } from "@/components/commun/statut";
import { ouNull, programmes } from "@/features/campus/api-campus";
import { AvisListePartielle } from "@/features/campus/composants";
import { FormulaireProgramme } from "@/features/campus/programmes";
import { traductions } from "@/i18n/serveur";
import { rolesCourants } from "@/session/serveur";

export const metadata: Metadata = { title: "Programmes" };

const TONS = { BROUILLON: "neutre", PUBLIE: "kola", ARCHIVE: "ochre" } as const;

/** Programmes de l'institution (ProgrammeService) : l'administrateur les voit tous, brouillons compris. */
export default async function Programmes() {
  const t = await traductions();
  const p = t.campus.programmes;
  if (!(await rolesCourants()).includes("ADMINISTRATEUR")) {
    return <EtatVide icone={ShieldX} titre={t.campus.administrateur.refus.nonAdministrateur} titrePage />;
  }
  // API indisponible : état vide qui le dit, plutôt que la page d'erreur.
  const lecture = await ouNull(programmes());
  const liste = lecture?.elements ?? [];
  return (
    <div className="space-y-8">
      <EnTetePage titre={p.titre} description={p.description} />
      <Panneau className="p-5"><FormulaireProgramme /></Panneau>
      {!lecture
        ? <EtatVide icone={CloudOff} titre={t.campus.listeIndisponible}>{t.campus.listeIndisponibleDetail}</EtatVide>
        : liste.length === 0
        ? <EtatVide icone={BookOpen} titre={p.aucun}>{p.aucunDetail}</EtatVide>
        : (
          <>
          <AvisListePartielle affiches={liste.length} total={lecture.total} t={t.campus} />
          <ul className="grid gap-4 md:grid-cols-2">
            {liste.map(x => (
              <li key={x.id} className="relative rounded-[var(--radius-sheet)] border border-line bg-surface p-5 hover:border-indigo">
                <h2 className="flex flex-wrap items-center gap-2 font-heading text-xl font-semibold">
                  <Link href={`/institution/programmes/${x.id}`} className="after:absolute after:inset-0">{x.intitule}</Link>
                  <Pastille ton={TONS[x.etat]}>{p.etats[x.etat]}</Pastille>
                </h2>
                <p className="mt-1 text-sm text-ink-2">{p.resume(x.annee, x.version)}</p>
              </li>
            ))}
          </ul>
          </>
        )}
    </div>
  );
}
