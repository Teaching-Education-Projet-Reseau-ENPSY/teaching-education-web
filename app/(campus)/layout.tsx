import { redirect, unstable_rethrow } from "next/navigation";
import { CoqueCampus } from "@/components/structure/coque-campus";
import { ErreurAppelApi } from "@/api/erreurs";
import { institution as lireInstitution } from "@/features/comptes/api-institutions";
import { MenuCompte } from "@/features/comptes/menu-compte";
import { ClocheNotifications } from "@/features/plateforme/composants-notifications";
import { traductions } from "@/i18n/serveur";
import { exigerConnexion, institutionChoisie, moi } from "@/session/serveur";

/**
 * Coque des espaces privés /campus et /institution. Exige une session et une institution
 * choisie dont l'utilisateur est membre ; la navigation suit ses rôles dans cette institution.
 */
export default async function LayoutCampus({ children }: { children: React.ReactNode }) {
  const identite = await exigerConnexion("/campus");
  const institutionId = await institutionChoisie();
  if (!institutionId) redirect("/choix-campus");

  let utilisateur;
  try {
    utilisateur = await moi();
  } catch (e) {
    if (e instanceof ErreurAppelApi && e.status === 401) redirect("/connexion?suite=/campus");
    throw e;
  }
  const appartenance = utilisateur.institutions.find(i => i.institutionId === institutionId && i.roles.length > 0);
  if (!appartenance) redirect("/choix-campus");

  const t = await traductions();
  // Nom, sigle et badge de l'institution, et son lien avec Yowyob. Fiche illisible : libellés génériques.
  const fiche = await lireInstitution(institutionId).catch(e => { unstable_rethrow(e); return null; });
  return (
    <CoqueCampus
      institution={fiche
        ? { nom: fiche.nom, sigle: fiche.code, verifiee: fiche.badgeVerifie, nonReliee: !fiche.organisationKernelId?.trim() }
        : { nom: t.structure.campus.monCampus }}
      utilisateur={{ nom: identite.nom, initiales: identite.initiales }}
      roles={appartenance.roles}
      rolesPlateforme={utilisateur.rolesPlateforme}
      compte={<MenuCompte identite={identite} changerCampus={utilisateur.institutions.length > 1} className="bg-on-indigo/15 hover:bg-on-indigo/25 dark:bg-ink/15" />}
      cloche={<ClocheNotifications />}
    >
      {children}
    </CoqueCampus>
  );
}
