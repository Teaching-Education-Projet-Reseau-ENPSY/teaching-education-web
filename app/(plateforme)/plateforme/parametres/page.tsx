import { EnTetePage, Panneau } from "@/components/commun/elements";
import { parametres } from "@/features/plateforme/api-plateforme";
import { LigneParametre } from "@/features/plateforme/composants-admin";
import { traductions } from "@/i18n/serveur";

export default async function PageParametres() {
  const t = await traductions();
  const a = t.plateforme.admin;

  let listeParametres: Awaited<ReturnType<typeof parametres>>["elements"] = [];
  try {
    const res = await parametres(0, 100);
    listeParametres = res.elements;
  } catch {
    // indisponible
  }

  return (
    <div className="space-y-6">
      <EnTetePage
        titre={a.parametre.titre}
        description={a.description}
      />
      <Panneau as="section">
        {listeParametres.length === 0 ? (
          <p className="text-sm text-ink-2">{a.parametre.aucun}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line text-xs font-semibold uppercase text-ink-2">
                  <th className="pb-2 pr-4">{a.parametre.cle}</th>
                  <th className="pb-2 pr-4" colSpan={2}>{a.parametre.valeur}</th>
                  <th className="pb-2">{a.parametre.modifie}</th>
                </tr>
              </thead>
              <tbody>
                {listeParametres.map((p) => (
                  <LigneParametre key={p.cle} parametre={p} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>
    </div>
  );
}
