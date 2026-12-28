import Link from "next/link";
import { Settings } from "lucide-react";
import { EnTetePage, Panneau } from "@/components/commun/elements";
import { mesNotifications } from "@/features/plateforme/api-plateforme";
import { ListeNotifications } from "@/features/plateforme/composants-notifications";
import { traductions } from "@/i18n/serveur";
import { exigerConnexion } from "@/session/serveur";

export default async function PageNotifications() {
  await exigerConnexion("/notifications");
  const t = await traductions();
  const p = t.plateforme.notifications;

  // Chargement côté serveur pour le rendu initial ; le composant client prend le relais pour les
  // mises à jour temps réel et les actions de lecture.
  let notifications: Awaited<ReturnType<typeof mesNotifications>>["elements"] = [];
  try {
    const res = await mesNotifications(0, 50);
    notifications = res.elements;
  } catch {
    // L'API peut être indisponible ; le composant client retentera.
  }

  return (
    <div className="space-y-6">
      <EnTetePage
        titre={p.titre}
        description={p.description}
        actions={
          <Link
            href="/notifications/preferences"
            className="flex items-center gap-2 rounded-[var(--radius)] border border-line px-3 py-2 text-sm font-medium hover:bg-surface"
          >
            <Settings className="size-4" aria-hidden />
            {p.preferences}
          </Link>
        }
      />
      <Panneau>
        <ListeNotifications initialNotifications={notifications} />
      </Panneau>
    </div>
  );
}
