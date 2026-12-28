import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { BadgeCheck, Building2 } from "lucide-react";
import { EnTetePage, Panneau } from "@/components/commun/elements";
import { Button } from "@/components/ui/button";
import { choisirInstitution } from "@/features/comptes/actions";
import { institution, type InstitutionVue } from "@/features/comptes/api-institutions";
import { traductions } from "@/i18n/serveur";
import { exigerConnexion, moi } from "@/session/serveur";

export const metadata: Metadata = { title: "Choisir un campus" };

/**
 * Compte campus membre de plusieurs institutions : choix de celle où travailler. Le nom et le code
 * viennent du module institutions (M3) ; s'il ne répond pas, le campus est simplement numéroté.
 */
export default async function ChoixCampus({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  await exigerConnexion("/choix-campus");
  const { suite } = await searchParams;
  const t = await traductions();
  const c = t.comptes.choixInstitution;
  const institutions = (await moi()).institutions.filter(i => i.roles.length > 0);
  const fiches = await Promise.all(institutions.map(async i => {
    try {
      return await institution(i.institutionId);
    } catch (e) {
      unstable_rethrow(e);
      return null as InstitutionVue | null;
    }
  }));
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-14 sm:px-6">
      <EnTetePage titre={c.titre} description={c.description} />
      <ul className="space-y-3">
        {institutions.map((i, n) => (
          <li key={i.institutionId}>
            <Panneau className="flex items-center gap-4">
              <Building2 className="size-6 shrink-0 text-indigo" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-heading font-semibold">
                  {fiches[n]?.nom ?? `${t.structure.campus.monCampus} ${n + 1}`}
                  {fiches[n] && <span className="font-mono text-xs font-normal text-ink-2">{fiches[n].code}</span>}
                  {fiches[n]?.badgeVerifie && <BadgeCheck className="size-4 text-kola" aria-label={c.verifiee} />}
                </p>
                <p className="text-sm text-ink-2">{c.roles} : {i.roles.map(r => t.structure.roles[r]).join(", ")}</p>
              </div>
              <form action={choisirInstitution}>
                <input type="hidden" name="institutionId" value={i.institutionId} />
                {suite && <input type="hidden" name="suite" value={suite} />}
                <Button type="submit">{c.entrer}</Button>
              </form>
            </Panneau>
          </li>
        ))}
      </ul>
    </div>
  );
}
