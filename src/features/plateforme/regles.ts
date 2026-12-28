import type { RolePlateforme } from "@/session/moi";

/** Vérifie si l'utilisateur a le rôle d'administrateur de la plateforme. */
export function estAdminPlateforme(roles: readonly RolePlateforme[]): boolean {
  return roles.includes("ADMINISTRATEUR");
}

/** Libellés des modèles de notification pour la navigation. */
export const MODELES_NOTIFICATIONS = [
  "INVITATION_MEMBRE",
  "RESSOURCE_DISPONIBLE",
  "PAIEMENT_CONFIRME",
  "NOTE_PUBLIEE",
  "INSTITUTION_VERIFIEE",
  "FICHIER_REFUSE",
  "SUPPORT_PLATEFORME",
  "ABONNEMENT_ECHEANCE",
] as const;
