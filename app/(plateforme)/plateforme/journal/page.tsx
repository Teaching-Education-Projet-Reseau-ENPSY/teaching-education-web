import { EnTetePage, Panneau } from "@/components/commun/elements";
import { journal } from "@/features/plateforme/api-plateforme";
import { langueCourante, traductions } from "@/i18n/serveur";

export default async function PageJournal() {
  const [t, langue] = await Promise.all([traductions(), langueCourante()]);
  const j = t.plateforme.admin.journal;
  const locale = langue === "en" ? "en-GB" : "fr-FR";

  let entrees: Awaited<ReturnType<typeof journal>>["elements"] = [];
  try {
    const res = await journal(0, 50);
    entrees = res.elements;
  } catch {
    // indisponible
  }

  return (
    <div className="space-y-6">
      <EnTetePage titre={j.titre} description={j.description} />
      <Panneau as="section">
        {entrees.length === 0 ? (
          <p className="text-sm text-ink-2">{j.aucune}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-semibold uppercase text-ink-2">
                  <th className="pb-2 pr-4">{j.date}</th>
                  <th className="pb-2 pr-4">{j.acteur}</th>
                  <th className="pb-2 pr-4">{j.action}</th>
                  <th className="pb-2 pr-4">{j.cible}</th>
                  <th className="pb-2">{j.detail}</th>
                </tr>
              </thead>
              <tbody>
                {entrees.map((e) => (
                  <tr key={e.id} className="border-b border-line text-sm">
                    <td className="py-3 pr-4 text-xs text-ink-2 whitespace-nowrap">
                      {new Date(e.creeLe).toLocaleString(locale, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs">{e.acteurId}</td>
                    <td className="py-3 pr-4 font-semibold">{e.action}</td>
                    <td className="py-3 pr-4 font-mono text-xs">{e.cibleId ?? "—"}</td>
                    <td className="py-3 text-ink-2">{e.detail ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>
    </div>
  );
}
