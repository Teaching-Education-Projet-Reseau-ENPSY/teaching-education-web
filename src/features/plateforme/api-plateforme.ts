import { z } from "zod";
import { appelApi } from "@/api/serveur";
import {
  AccesSupport,
  IndicateursAdmin,
  IndicateursCampus,
  Notification,
  PageJournal,
  PageNotification,
  PageParametre,
  PageSuspension,
  Parametre,
  PreferenceNotification,
  Suspension,
  TAILLE_LISTE,
  TicketTempsReel,
} from "./types-plateforme";

export type {
  AccesSupport,
  EtatAccesSupport,
  EntreeJournal,
  IndicateursAdmin,
  IndicateursCampus,
  ModeleNotification,
  Notification,
  PageJournal,
  PageNotification,
  PageParametre,
  PageSuspension,
  Parametre,
  PreferenceNotification,
  Suspension,
  TicketTempsReel,
} from "./types-plateforme";

export { TAILLE_LISTE } from "./types-plateforme";

// ------------------------------------------------------------------ Notifications

/** Boîte de réception de l'utilisateur connecté. */
export function mesNotifications(pg = 0, taille = TAILLE_LISTE) {
  return appelApi(
    `/api/plateforme/notifications?page=${pg}&taille=${taille}`,
    { schema: PageNotification }
  );
}

/** Marquer une notification comme lue (POST /api/plateforme/notifications/{id}/lecture). */
export function marquerLue(notificationId: string) {
  return appelApi(
    `/api/plateforme/notifications/${encodeURIComponent(notificationId)}/lecture`,
    { methode: "POST", schema: Notification }
  );
}

/** Ticket temps réel (exige X-Institution-Id). */
export function ticketTempsReel() {
  return appelApi("/api/plateforme/notifications/ticket-temps-reel", {
    methode: "POST",
    schema: TicketTempsReel,
    institution: true,
  });
}

/**
 * Lire les préférences de notification de l'utilisateur.
 * ⚠ Endpoint non présent dans plateforme.yaml — documenté dans plateforme-facades.md uniquement.
 *   Chemin attendu : GET /api/plateforme/notifications/preferences
 */
export function preferences() {
  return appelApi("/api/plateforme/notifications/preferences", {
    schema: z.array(PreferenceNotification),
  });
}

/**
 * Mettre à jour une préférence de notification.
 * ⚠ Endpoint non présent dans plateforme.yaml — documenté dans plateforme-facades.md uniquement.
 *   Chemin attendu : PUT /api/plateforme/notifications/preferences/{modele}
 */
export function mettreAJourPreference(modele: string, emailActif: boolean) {
  return appelApi(
    `/api/plateforme/notifications/preferences/${encodeURIComponent(modele)}`,
    { methode: "PUT", corps: { emailActif }, schema: PreferenceNotification }
  );
}

// ------------------------------------------------------------------ Administration plateforme

/** Liste des suspensions (admin plateforme). */
export function suspensions(activesSeulement = true, pg = 0, taille = TAILLE_LISTE) {
  return appelApi(
    `/api/plateforme/admin/suspensions?activesSeulement=${activesSeulement}&page=${pg}&taille=${taille}`,
    { schema: PageSuspension }
  );
}

/** Suspendre un utilisateur. */
export function suspendreUtilisateur(utilisateurId: string, motif: string) {
  return appelApi("/api/plateforme/admin/suspensions", {
    methode: "POST",
    corps: { utilisateurId, motif },
    schema: Suspension,
  });
}

/** Lever une suspension. */
export function leverSuspension(suspensionId: string) {
  return appelApi(
    `/api/plateforme/admin/suspensions/${encodeURIComponent(suspensionId)}/levee`,
    { methode: "POST", schema: Suspension }
  );
}

// ------------------------------------------------------------------ Paramètres

/** Liste des paramètres de la plateforme. */
export function parametres(pg = 0, taille = TAILLE_LISTE) {
  return appelApi(
    `/api/plateforme/admin/parametres?page=${pg}&taille=${taille}`,
    { schema: PageParametre }
  );
}

/** Enregistrer un paramètre. */
export function mettreAJourParametre(cle: string, valeur: string) {
  return appelApi(`/api/plateforme/admin/parametres/${encodeURIComponent(cle)}`, {
    methode: "PUT",
    corps: { valeur },
    schema: Parametre,
  });
}

// ------------------------------------------------------------------ Journal

/** Journal des actions d'administration. */
export function journal(pg = 0, taille = TAILLE_LISTE) {
  return appelApi(
    `/api/plateforme/admin/journal?page=${pg}&taille=${taille}`,
    { schema: PageJournal }
  );
}

// ------------------------------------------------------------------ Accès support

/**
 * Lister les accès support pour l'admin d'institution.
 * ⚠ Endpoint non présent dans plateforme.yaml — documenté dans plateforme-facades.md uniquement.
 */
export function accesSupportInstitution() {
  return appelApi("/api/plateforme/support", {
    schema: z.array(AccesSupport),
    institution: true,
  });
}

/**
 * Lister les demandes d'accès support de l'admin plateforme.
 * ⚠ Endpoint non présent dans plateforme.yaml — documenté dans plateforme-facades.md uniquement.
 */
export function demandesAccesSupport() {
  return appelApi("/api/plateforme/support/demandes", {
    schema: z.array(AccesSupport),
  });
}

/**
 * Fermer un accès support.
 * ⚠ Endpoint non présent dans plateforme.yaml — documenté dans plateforme-facades.md uniquement.
 */
export function fermerAccesSupport(accesId: string) {
  return appelApi(
    `/api/plateforme/support/${encodeURIComponent(accesId)}/fermeture`,
    { methode: "POST", schema: AccesSupport }
  );
}

// ------------------------------------------------------------------ Tableaux de bord

/** Indicateurs de l'institution (exige X-Institution-Id). */
export function indicateursCampus() {
  return appelApi("/api/plateforme/tableaux-de-bord/campus", {
    schema: IndicateursCampus,
    institution: true,
  });
}

/** Indicateurs globaux de la plateforme (admin plateforme uniquement). */
export function indicateursAdmin() {
  return appelApi("/api/plateforme/tableaux-de-bord/admin", {
    schema: IndicateursAdmin,
  });
}
