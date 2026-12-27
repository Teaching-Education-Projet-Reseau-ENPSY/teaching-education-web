import { z } from "zod";
import { appelApi } from "@/api/serveur";

/**
 * Client du contrat docs/contrats/campus.yaml (module campus de teaching-education-api, M4),
 * partie lue par l'étudiant (CU18). Toutes ces routes exigent l'institution choisie
 * (X-Institution-Id). L'API filtre selon le rôle : un étudiant ne reçoit que ses classes actives
 * et leurs ressources publiées ; une classe d'une autre institution donne 404 ; une classe dont
 * il a été retiré, 403 ACCES_REFUSE.
 */

const page = <T extends z.ZodType>(element: T) => z.object({
  elements: z.array(element),
  page: z.number(),
  taille: z.number(),
  total: z.number(),
  pages: z.number()
});

export const Classe = z.object({
  id: z.string(),
  nom: z.string(),
  anneeAcademique: z.string(),
  archivee: z.boolean(),
  programmeId: z.string().nullable().optional(),
  matiereId: z.string().nullable().optional(),
  creeLe: z.string().optional()
});
export type Classe = z.infer<typeof Classe>;

export const TypeRessource = z.enum(["FICHE_DE_COURS", "TD", "QUIZ"]);
export type TypeRessource = z.infer<typeof TypeRessource>;

export const Ressource = z.object({
  id: z.string(),
  classeId: z.string(),
  titre: z.string(),
  type: TypeRessource,
  etat: z.enum(["BROUILLON", "PUBLIEE", "ARCHIVEE"]),
  version: z.number(),
  echeance: z.string().nullable().optional(),
  fichierId: z.string().nullable().optional(),
  creeLe: z.string().optional()
});
export type Ressource = z.infer<typeof Ressource>;

/** Classes la plus récente d'abord ; 100 suffisent largement à un étudiant (pas de pagination à l'écran). */
export function mesClasses() {
  return appelApi("/api/campus/classes?page=0&taille=100", { schema: page(Classe), institution: true });
}

export function classe(classeId: string) {
  return appelApi(`/api/campus/classes/${encodeURIComponent(classeId)}`, { schema: Classe, institution: true });
}

export function ressourcesDe(classeId: string) {
  return appelApi(`/api/campus/classes/${encodeURIComponent(classeId)}/ressources?page=0&taille=100`, { schema: page(Ressource), institution: true });
}

// ------------------------------------------------------------------ formateur affecté à la classe
// L'API vérifie l'affectation (RessourceClasseService.verifierEditionClasse) : 403 ACCES_REFUSE
// pour un formateur qui n'est pas affecté à la classe. Elle lui renvoie toutes les ressources,
// brouillons compris.

export const RoleClasse = z.enum(["FORMATEUR", "ETUDIANT", "TUTEUR"]);
export const MembreClasse = z.object({
  id: z.string(),
  classeId: z.string(),
  utilisateurId: z.string(),
  role: RoleClasse,
  creeLe: z.string().optional()
});
export type MembreClasse = z.infer<typeof MembreClasse>;

/** Corps de CreerRessourceRequete (campus.yaml). Le fichier joint viendra avec la façade fichiers (M9). */
export type NouvelleRessource = { titre: string; type: TypeRessource; echeance?: string };

const chemin = (classeId: string) => `/api/campus/classes/${encodeURIComponent(classeId)}`;

export function membresDe(classeId: string) {
  return appelApi(`${chemin(classeId)}/membres`, { schema: z.array(MembreClasse), institution: true });
}

export function creerRessource(classeId: string, ressource: NouvelleRessource) {
  return appelApi(`${chemin(classeId)}/ressources`, { methode: "POST", corps: ressource, schema: Ressource, institution: true });
}

export function publierRessource(classeId: string, ressourceId: string) {
  return appelApi(`${chemin(classeId)}/ressources/${encodeURIComponent(ressourceId)}/publication`, { methode: "PATCH", schema: Ressource, institution: true });
}

export function supprimerRessource(classeId: string, ressourceId: string) {
  return appelApi(`${chemin(classeId)}/ressources/${encodeURIComponent(ressourceId)}`, { methode: "DELETE", schema: z.undefined(), institution: true });
}

// ------------------------------------------------------------------ administrateur de l'institution
// Réservé au rôle ADMINISTRATEUR (ClasseVirtuelleService) : il voit toutes les classes de
// l'institution, les crée, les archive et en gère les membres.

export const Programme = z.object({
  id: z.string(),
  intitule: z.string(),
  annee: z.string(),
  version: z.number(),
  etat: z.enum(["BROUILLON", "PUBLIE", "ARCHIVE"]),
  creeLe: z.string().optional()
});
export type Programme = z.infer<typeof Programme>;

/** Corps de CreerClasseRequete (campus.yaml). La matière viendra avec l'écran des programmes. */
export type NouvelleClasse = { nom: string; anneeAcademique: string; programmeId?: string };
export type NouveauMembre = { utilisateurId: string; role: z.infer<typeof RoleClasse> };

export function programmes() {
  return appelApi("/api/campus/programmes?page=0&taille=100", { schema: page(Programme), institution: true });
}

export function creerClasse(classe: NouvelleClasse) {
  return appelApi("/api/campus/classes", { methode: "POST", corps: classe, schema: Classe, institution: true });
}

export function archiverClasse(classeId: string) {
  return appelApi(`${chemin(classeId)}/archivage`, { methode: "PATCH", schema: Classe, institution: true });
}

export function ajouterMembre(classeId: string, membre: NouveauMembre) {
  return appelApi(`${chemin(classeId)}/membres`, { methode: "POST", corps: membre, schema: MembreClasse, institution: true });
}

export function retirerMembre(classeId: string, membreId: string) {
  return appelApi(`${chemin(classeId)}/membres/${encodeURIComponent(membreId)}`, { methode: "DELETE", schema: z.undefined(), institution: true });
}
