/**
 * Schémas Zod et types TypeScript du module plateforme.
 * Ce fichier n'importe rien de server-only et peut être utilisé côté client et serveur.
 */
import { z } from "zod";

export const TAILLE_LISTE = 50;

export const page = <T extends z.ZodType>(element: T) =>
  z.object({
    elements: z.array(element),
    page: z.number(),
    taille: z.number(),
    total: z.number(),
    pages: z.number(),
  });

// ------------------------------------------------------------------ Notifications

export const ModeleNotification = z.enum([
  "INVITATION_MEMBRE",
  "RESSOURCE_DISPONIBLE",
  "PAIEMENT_CONFIRME",
  "NOTE_PUBLIEE",
  "INSTITUTION_VERIFIEE",
  "FICHIER_REFUSE",
  "SUPPORT_PLATEFORME",
  "ABONNEMENT_ECHEANCE",
]);
export type ModeleNotification = z.infer<typeof ModeleNotification>;

export const Notification = z.object({
  id: z.string(),
  destinataireId: z.string(),
  institutionId: z.string().nullable().optional(),
  modele: z.string(),
  titre: z.string(),
  corps: z.string().optional(),
  lue: z.boolean(),
  creeLe: z.string(),
});
export type Notification = z.infer<typeof Notification>;

export const PageNotification = page(Notification);
export type PageNotification = z.infer<typeof PageNotification>;

export const TicketTempsReel = z.object({
  webSocketUrl: z.string(),
  ticketExpiresAt: z.string(),
});
export type TicketTempsReel = z.infer<typeof TicketTempsReel>;

export const PreferenceNotification = z.object({
  modele: z.string(),
  emailActif: z.boolean(),
});
export type PreferenceNotification = z.infer<typeof PreferenceNotification>;

// ------------------------------------------------------------------ Administration

export const Suspension = z.object({
  id: z.string(),
  utilisateurId: z.string(),
  motif: z.string(),
  auteurId: z.string(),
  debut: z.string(),
  fin: z.string().nullable().optional(),
  active: z.boolean(),
});
export type Suspension = z.infer<typeof Suspension>;

export const PageSuspension = page(Suspension);
export type PageSuspension = z.infer<typeof PageSuspension>;

export const Parametre = z.object({
  cle: z.string(),
  valeur: z.string().nullable().optional(),
  modifieLe: z.string().optional(),
});
export type Parametre = z.infer<typeof Parametre>;

export const PageParametre = page(Parametre);
export type PageParametre = z.infer<typeof PageParametre>;

export const EntreeJournal = z.object({
  id: z.string(),
  acteurId: z.string(),
  action: z.string(),
  cibleId: z.string().optional(),
  detail: z.string().optional(),
  creeLe: z.string(),
});
export type EntreeJournal = z.infer<typeof EntreeJournal>;

export const PageJournal = page(EntreeJournal);
export type PageJournal = z.infer<typeof PageJournal>;

export const EtatAccesSupport = z.enum(["EN_ATTENTE", "ACCEPTE", "REFUSE", "FERME", "EXPIRE"]);
export type EtatAccesSupport = z.infer<typeof EtatAccesSupport>;

export const AccesSupport = z.object({
  id: z.string(),
  institutionId: z.string(),
  demandeurId: z.string(),
  etat: EtatAccesSupport,
  notesAutorisees: z.boolean().optional(),
  copiesAutorisees: z.boolean().optional(),
  creeLe: z.string(),
  expireLe: z.string().optional(),
});
export type AccesSupport = z.infer<typeof AccesSupport>;

// ------------------------------------------------------------------ Tableaux de bord

export const IndicateursCampus = z.object({
  institutionId: z.string(),
  fichiers: z.number(),
  notifications: z.number(),
});
export type IndicateursCampus = z.infer<typeof IndicateursCampus>;

export const IndicateursAdmin = z.object({
  fichiers: z.number(),
  notifications: z.number(),
  suspensionsActives: z.number(),
  actionsJournal: z.number(),
});
export type IndicateursAdmin = z.infer<typeof IndicateursAdmin>;
