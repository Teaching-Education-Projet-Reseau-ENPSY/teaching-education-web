import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EnTetePage, Panneau } from "@/components/commun/elements";
import { preferences } from "@/features/plateforme/api-plateforme";
import { PreferencesNotification } from "@/features/plateforme/composants-notifications";
import { traductions } from "@/i18n/serveur";
import { exigerConnexion } from "@/session/serveur";

export default async function PagePreferencesNotification() {
  await exigerConnexion("/notifications/preferences");
  const t = await traductions();
  const p = t.plateforme.preferences;

  let initialPrefs: Awaited<ReturnType<typeof preferences>> = [];
  try {
    initialPrefs = await preferences();
  } catch {
    // ⚠ GET /api/plateforme/notifications/preferences existe dans teaching-education-api
    // mais n'est pas encore dans plateforme.yaml — voir docs/MISSING_APIS_M9.md.
  }

  return (
    <div className="space-y-6">
      <EnTetePage
        titre={p.titre}
        description={p.description}
        actions={
          <Link
            href="/notifications"
            className="flex items-center gap-2 rounded-[var(--radius)] border border-line px-3 py-2 text-sm font-medium hover:bg-surface"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {p.retour}
          </Link>
        }
      />
      <Panneau>
        <PreferencesNotification initialPreferences={initialPrefs} />
      </Panneau>
    </div>
  );
}
