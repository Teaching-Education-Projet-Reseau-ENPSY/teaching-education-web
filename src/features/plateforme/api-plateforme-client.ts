"use client";
import { z } from "zod";
import { apiClient } from "@/api/client";
import {
  Notification,
  PageNotification,
  PreferenceNotification,
  TAILLE_LISTE,
} from "./types-plateforme";

/** Boîte de réception depuis un composant client. */
export function mesNotificationsClient(page = 0, taille = TAILLE_LISTE, signal?: AbortSignal) {
  return apiClient(`/plateforme/notifications?page=${page}&taille=${taille}`, {
    schema: PageNotification,
    signal,
  });
}

/** Nombre de notifications non lues (pour le badge de la cloche). */
export async function compterNonLues(signal?: AbortSignal): Promise<number> {
  const res = await apiClient(`/plateforme/notifications?page=0&taille=50`, {
    schema: z.object({
      total: z.number(),
      elements: z.array(Notification),
    }),
    signal,
  });
  return res.elements.filter((n) => !n.lue).length;
}

/** Marquer lue depuis un composant client. */
export function marquerLueClient(notificationId: string, signal?: AbortSignal) {
  return apiClient(
    `/plateforme/notifications/${encodeURIComponent(notificationId)}/lecture`,
    { methode: "POST", schema: Notification, signal }
  );
}

/** Préférences de notification depuis un composant client. */
export function preferencesClient(signal?: AbortSignal) {
  return apiClient("/plateforme/notifications/preferences", {
    schema: z.array(PreferenceNotification),
    signal,
  });
}

/** Mettre à jour une préférence depuis un composant client. */
export function mettreAJourPreferenceClient(modele: string, emailActif: boolean, signal?: AbortSignal) {
  return apiClient(
    `/plateforme/notifications/preferences/${encodeURIComponent(modele)}`,
    { methode: "PUT", corps: { emailActif }, schema: PreferenceNotification, signal }
  );
}
