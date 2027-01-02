import { z } from "zod";
import { appelApi } from "@/api/serveur";

/**
 * Client des routes d'édition d'un cours public (contrat catalogue.yaml, M6) et du rattachement de
 * ses fichiers (contrat plateforme.yaml, M9). Un cours qui n'appartient pas à l'utilisateur répond
 * 404. Chaque modification renvoie le cours et sa dernière version.
 */
export const EtatVersion = z.enum(["BROUILLON", "EN_REVUE", "PUBLIE", "REFUSE", "RETIRE", "REMPLACEE"]);
export type EtatVersion = z.infer<typeof EtatVersion>;
export const DiffusionCours = z.enum(["PRIVE_CAMPUS", "PUBLIC_GRATUIT", "PUBLIC_PAYANT"]);
export const TypeUnite = z.enum(["VIDEO", "AUDIO", "DOCUMENT", "TEXTE", "LIEN", "QUIZ"]);
export type TypeUnite = z.infer<typeof TypeUnite>;
const Niveau = z.enum(["DEBUTANT", "INTERMEDIAIRE", "AVANCE"]);
const texte = z.string().nullable().optional();

export const Contenu = z.object({ fichierId: texte, texte, url: texte, lienLecture: texte });
export const Unite = z.object({
  id: z.string(),
  titre: z.string(),
  ordre: z.number(),
  type: TypeUnite,
  obligatoire: z.boolean(),
  telechargeable: z.boolean(),
  apercu: z.boolean(),
  nombreElements: z.number().nullable().optional(),
  contenu: Contenu.nullable().optional()
});
export type Unite = z.infer<typeof Unite>;
export const Section = z.object({ id: z.string(), titre: z.string(), ordre: z.number(), unites: z.array(Unite) });
export type Section = z.infer<typeof Section>;
export const Version = z.object({
  id: z.string(),
  numero: z.number(),
  etat: EtatVersion,
  titre: z.string(),
  description: texte,
  langue: z.string(),
  categorie: texte,
  niveau: Niveau.nullable().optional(),
  motifDecision: texte,
  creeLe: z.string(),
  soumiseLe: texte,
  publieeLe: texte,
  revision: z.number(),
  sections: z.array(Section)
});
export type Version = z.infer<typeof Version>;
export const Cours = z.object({
  id: z.string(),
  auteurId: z.string(),
  diffusion: DiffusionCours,
  institutionId: texte,
  creeLe: z.string(),
  version: Version
});
export type Cours = z.infer<typeof Cours>;

export const CoursResume = z.object({
  id: z.string(),
  diffusion: DiffusionCours,
  version: z.number(),
  etat: EtatVersion,
  titre: z.string(),
  langue: z.string(),
  categorie: texte,
  niveau: Niveau.nullable().optional(),
  creeLe: z.string(),
  soumiseLe: texte,
  publieeLe: texte
});
export type CoursResume = z.infer<typeof CoursResume>;

export const Decision = z.object({
  version: z.number(),
  decision: z.enum(["SOUMISE", "PUBLIEE", "REFUSEE", "RETIREE"]),
  motif: texte,
  acteurId: z.string(),
  decideLe: z.string()
});
export type Decision = z.infer<typeof Decision>;

export const pageDe = <T extends z.ZodType>(element: T) => z.object({
  elements: z.array(element), page: z.number(), taille: z.number(), total: z.number(), pages: z.number()
});

const RACINE = "/api/catalogue/cours";
const c = (coursId: string) => `${RACINE}/${encodeURIComponent(coursId)}`;
const s = (coursId: string, sectionId: string) => `${c(coursId)}/sections/${encodeURIComponent(sectionId)}`;
const u = (coursId: string, uniteId: string) => `${c(coursId)}/unites/${encodeURIComponent(uniteId)}`;
const modifier = (chemin: string, methode: "POST" | "PUT" | "DELETE", corps?: unknown) => appelApi(chemin, { methode, corps, schema: Cours });

export function mesCours(filtre: { etat?: EtatVersion; page: number }, taille = 20) {
  const p = new URLSearchParams({ page: String(filtre.page), taille: String(taille) });
  if (filtre.etat) p.set("etat", filtre.etat);
  return appelApi(`${RACINE}?${p}`, { schema: pageDe(CoursResume) });
}
export const lireCours = (coursId: string) => appelApi(c(coursId), { schema: Cours });
export const decisionsDe = (coursId: string) => appelApi(`${c(coursId)}/decisions?page=0&taille=20`, { schema: pageDe(Decision) });

export const creerCours = (corps: object) => modifier(RACINE, "POST", corps);
export const modifierDescriptif = (coursId: string, corps: object) => modifier(`${c(coursId)}/descriptif`, "PUT", corps);
export const changerDiffusion = (coursId: string, diffusion: "PUBLIC_GRATUIT" | "PUBLIC_PAYANT") => modifier(`${c(coursId)}/diffusion`, "PUT", { diffusion });
export const soumettreCours = (coursId: string) => modifier(`${c(coursId)}/soumission`, "POST");
export const nouvelleVersionCours = (coursId: string) => modifier(`${c(coursId)}/versions`, "POST");

export const ajouterSection = (coursId: string, titre: string) => modifier(`${c(coursId)}/sections`, "POST", { titre });
export const renommerSection = (coursId: string, sectionId: string, titre: string) => modifier(s(coursId, sectionId), "PUT", { titre });
export const deplacerSection = (coursId: string, sectionId: string, position: number) => modifier(`${s(coursId, sectionId)}/position`, "PUT", { position });
export const supprimerSection = (coursId: string, sectionId: string) => modifier(s(coursId, sectionId), "DELETE");

export const ajouterUnite = (coursId: string, sectionId: string, corps: object) => modifier(`${s(coursId, sectionId)}/unites`, "POST", corps);
export const modifierUnite = (coursId: string, uniteId: string, corps: object) => modifier(u(coursId, uniteId), "PUT", corps);
export const deplacerUnite = (coursId: string, uniteId: string, corps: { sectionId: string; position: number }) => modifier(`${u(coursId, uniteId)}/position`, "PUT", corps);
export const supprimerUnite = (coursId: string, uniteId: string) => modifier(u(coursId, uniteId), "DELETE");

export const deposerContenu = (coursId: string, uniteId: string, corps: { fichierId: string } | { texte: string } | { url: string }) =>
  modifier(`${u(coursId, uniteId)}/contenu`, "PUT", corps);
export const retirerContenu = (coursId: string, uniteId: string) => modifier(`${u(coursId, uniteId)}/contenu`, "DELETE");

/** Fichier déjà téléversé (route /api/fichiers), rattaché à son propriétaire ; l'API contrôle le type et la taille réels. */
export function rattacherFichier(corps: { kernelFileId: string; nom: string; typeMime: string; tailleOctets: number }) {
  return appelApi("/api/plateforme/fichiers-publics", { methode: "POST", corps: { ...corps, usage: "CONTENU" }, schema: z.object({ id: z.string() }) });
}
