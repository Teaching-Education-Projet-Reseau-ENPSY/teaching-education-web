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
