import { redirect } from "next/navigation";
import { CoqueCampus } from "@/components/structure/coque-campus";
import { ErreurAppelApi } from "@/api/erreurs";
import { MenuCompte } from "@/features/comptes/menu-compte";
import { ClocheNotifications } from "@/features/plateforme/composants-notifications";
import { traductions } from "@/i18n/serveur";
import { exigerConnexion, moi } from "@/session/serveur";

/**
 * Coque de l'espace administrateur global de la plateforme (`/plateforme/*`).
 * Exige une session et le rôle `ADMINISTRATEUR` dans `rolesPlateforme`.
 * Ne requiert PAS d'institution choisie — un admin plateforme n'est pas
 * nécessairement membre d'une institution.
 */
export default async function LayoutPlateforme({ children }: { children: React.ReactNode }) {
  const identite = await exigerConnexion("/plateforme");

  let utilisateur;
  try {
    utilisateur = await moi();
  } catch (e) {
    if (e instanceof ErreurAppelApi && e.status === 401) redirect("/connexion?suite=/plateforme");
    throw e;
  }

  if (!utilisateur.rolesPlateforme.includes("ADMINISTRATEUR")) redirect("/catalogue");

  const t = await traductions();
  return (
    <CoqueCampus
      institution={{ nom: t.structure.campus.sectionPlateforme }}
      utilisateur={{ nom: identite.nom, initiales: identite.initiales }}
      roles={[]}
      rolesPlateforme={utilisateur.rolesPlateforme}
      compte={<MenuCompte identite={identite} changerCampus={false} className="bg-on-indigo/15 hover:bg-on-indigo/25 dark:bg-ink/15" />}
      cloche={<ClocheNotifications />}
    >
      {children}
    </CoqueCampus>
  );
}
