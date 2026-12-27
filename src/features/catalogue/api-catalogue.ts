import { z } from "zod";
import { appelApi } from "@/api/serveur";
import type { Recherche } from "./regles";

/**
 * Client des routes publiques du catalogue (contrat catalogue.yaml, M6) et de l'offre d'un cours
 * (contrat vente.yaml, M7). Sans jeton : le catalogue public est le même pour tous. Aucun cours de
 * campus, brouillon, en revue ou retiré n'y figure ; un cours non publié répond 404.
 */

export const Niveau = z.enum(["DEBUTANT", "INTERMEDIAIRE", "AVANCE"]);
export type Niveau = z.infer<typeof Niveau>;
export const Diffusion = z.enum(["PUBLIC_GRATUIT", "PUBLIC_PAYANT"]);
export type Diffusion = z.infer<typeof Diffusion>;
export const TypeUnite = z.enum(["VIDEO", "AUDIO", "DOCUMENT", "TEXTE", "LIEN", "QUIZ"]);
export type TypeUnite = z.infer<typeof TypeUnite>;

export const Formation = z.object({
  id: z.string(),
  diffusion: Diffusion,
  version: z.number(),
  titre: z.string(),
  description: z.string(),
  langue: z.string(),
  categorie: z.string().nullable().optional(),
  niveau: Niveau.nullable().optional(),
  publieeLe: z.string()
});
export type Formation = z.infer<typeof Formation>;

const PageFormations = z.object({
  elements: z.array(Formation),
  page: z.number(),
  taille: z.number(),
  total: z.number(),
  pages: z.number()
});
export type PageFormations = z.infer<typeof PageFormations>;

export const Fiche = Formation.extend({
  sections: z.array(z.object({
    id: z.string(),
    titre: z.string(),
    ordre: z.number(),
    unites: z.array(z.object({
      id: z.string(),
      titre: z.string(),
      ordre: z.number(),
      type: TypeUnite,
      obligatoire: z.boolean(),
      apercu: z.boolean(),
      nombreElements: z.number().nullable().optional()
    }))
  }))
});
export type Fiche = z.infer<typeof Fiche>;

export const Apercu = z.object({
  uniteId: z.string(),
  titre: z.string(),
  type: TypeUnite,
  texte: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  lienLecture: z.string().nullable().optional()
});
export type Apercu = z.infer<typeof Apercu>;

/** Offre en vigueur (vente.yaml, OffreReponse) : prix en FCFA ; `enVente` faux si une unité n'a pas de prix. */
export const Offre = z.object({
  coursId: z.string(),
  enVente: z.boolean(),
  prixComplet: z.number().nullable().optional(),
  modeVente: z.enum(["COMPLET", "UNITES", "MIXTE"]).nullable().optional(),
  apercus: z.array(z.string()).optional(),
  unites: z.array(z.object({ uniteId: z.string(), prixBase: z.number() })).optional()
});
export type Offre = z.infer<typeof Offre>;

const Categories = z.array(z.object({ categorie: z.string(), formations: z.number() }));

const id = (v: string) => encodeURIComponent(v);

/** Formations publiées. Avec des mots-clés : les plus pertinentes d'abord ; sans : les plus récentes. */
export function rechercher(r: Recherche, taille = 12) {
  const p = new URLSearchParams();
  if (r.q) p.set("q", r.q);
  if (r.categorie) p.set("categorie", r.categorie);
  if (r.niveau) p.set("niveau", r.niveau);
  if (r.langue) p.set("langue", r.langue);
  if (r.diffusion) p.set("diffusion", r.diffusion);
  p.set("page", String(r.page));
  p.set("taille", String(taille));
  return appelApi(`/api/public/catalogue/cours?${p}`, { schema: PageFormations, anonyme: true });
}

export function categories() {
  return appelApi("/api/public/catalogue/categories", { schema: Categories, anonyme: true });
}

export function fiche(coursId: string) {
  return appelApi(`/api/public/catalogue/cours/${id(coursId)}`, { schema: Fiche, anonyme: true });
}

export function apercu(coursId: string, uniteId: string) {
  return appelApi(`/api/public/catalogue/cours/${id(coursId)}/unites/${id(uniteId)}/apercu`, { schema: Apercu, anonyme: true });
}

export function offre(coursId: string) {
  return appelApi(`/api/public/vente/cours/${id(coursId)}/offre`, { schema: Offre, anonyme: true });
}
