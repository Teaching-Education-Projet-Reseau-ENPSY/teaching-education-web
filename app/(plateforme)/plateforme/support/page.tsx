import { EnTetePage, Panneau } from "@/components/commun/elements";
import { demandesAccesSupport } from "@/features/plateforme/api-plateforme";
import { LigneAccesSupport } from "@/features/plateforme/composants-admin";
import { traductions } from "@/i18n/serveur";

export default async function PageSupport() {
  const t = await traductions();
  const a = t.plateforme.admin;
  const s = a.support;

  let demandes: Awaited<ReturnType<typeof demandesAccesSupport>> = [];
  try {
    demandes = await demandesAccesSupport();
  } catch {
    // ⚠ GET /api/plateforme/support/demandes existe dans teaching-education-api
    // mais n'est pas encore dans plateforme.yaml — voir docs/MISSING_APIS_M9.md.
  }

  return (
    <div className="space-y-6">
      <EnTetePage titre={s.titre} description={s.description} />
      <Panneau as="section">
        {demandes.length === 0 ? (
          <p className="text-sm text-ink-2">{s.aucune}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-semibold uppercase text-ink-2">
                  <th className="pb-2 pr-4">{s.colonnes.demandeur}</th>
                  <th className="pb-2 pr-4">{s.colonnes.institution}</th>
                  <th className="pb-2 pr-4">{s.colonnes.etat}</th>
                  <th className="pb-2">{s.colonnes.action}</th>
                </tr>
              </thead>
              <tbody>
                {demandes.map((d) => (
                  <LigneAccesSupport key={d.id} acces={d} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>
    </div>
  );
}
