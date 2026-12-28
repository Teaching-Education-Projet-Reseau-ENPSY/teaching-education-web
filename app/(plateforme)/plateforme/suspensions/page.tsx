import { EnTetePage, Panneau, TitrePanneau } from "@/components/commun/elements";
import { suspensions } from "@/features/plateforme/api-plateforme";
import { FormulaireSuspension, LigneSuspension } from "@/features/plateforme/composants-admin";
import { traductions } from "@/i18n/serveur";

export default async function PageSuspensions() {
  const t = await traductions();
  const a = t.plateforme.admin;

  let listeSuspensions: Awaited<ReturnType<typeof suspensions>>["elements"] = [];
  try {
    const res = await suspensions(false, 0, 50);
    listeSuspensions = res.elements;
  } catch {
    // indisponible
  }

  return (
    <div className="space-y-8">
      <EnTetePage
        titre={a.suspension.titre}
        description={a.titre}
      />

      <Panneau>
        <FormulaireSuspension />
      </Panneau>

      <Panneau as="section">
        <TitrePanneau>{a.suspension.titre} — liste</TitrePanneau>
        {listeSuspensions.length === 0 ? (
          <p className="text-sm text-ink-2">{a.suspension.aucune}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-semibold uppercase text-ink-2">
                  <th className="pb-2 pr-4">{a.suspension.colonnes.utilisateur}</th>
                  <th className="pb-2 pr-4">{a.suspension.colonnes.motif}</th>
                  <th className="pb-2 pr-4">{a.suspension.colonnes.depuis}</th>
                  <th className="pb-2 pr-4">{a.suspension.colonnes.etat}</th>
                  <th className="pb-2">{a.suspension.colonnes.action}</th>
                </tr>
              </thead>
              <tbody>
                {listeSuspensions.map((s) => (
                  <LigneSuspension key={s.id} suspension={s} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>
    </div>
  );
}
