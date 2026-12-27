import { z } from "zod";
import { unstable_rethrow } from "next/navigation";
import { appelApi } from "@/api/serveur";

/** Taille des pages lues pour les listes du campus (contrat : page, taille, total). */
export const TAILLE_LISTE = 100;

/**
 * Liste facultative : null si l'API ne répond pas, pour afficher un état vide au lieu de la page
 * d'erreur. Les redirections (session fermée, compte supprimé) passent.
 */
export async function ouNull<T>(lecture: Promise<T>): Promise<T | null> {
  try {
    return await lecture;
  } catch (e) {
    unstable_rethrow(e);
    console.warn("Liste du campus indisponible :", e instanceof Error ? e.message : e);
    return null;
  }
}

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

/** Classes, la plus récente d'abord : une page de TAILLE_LISTE, avec avis si le total la dépasse. */
export function mesClasses() {
  return appelApi(`/api/campus/classes?page=0&taille=${TAILLE_LISTE}`, { schema: page(Classe), institution: true });
}

export function classe(classeId: string) {
  return appelApi(`/api/campus/classes/${encodeURIComponent(classeId)}`, { schema: Classe, institution: true });
}

export function ressourcesDe(classeId: string) {
  return appelApi(`/api/campus/classes/${encodeURIComponent(classeId)}/ressources?page=0&taille=${TAILLE_LISTE}`, { schema: page(Ressource), institution: true });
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
  return appelApi(`/api/campus/programmes?page=0&taille=${TAILLE_LISTE}`, { schema: page(Programme), institution: true });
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

// ------------------------------------------------------------------ programmes (ProgrammeService, InscriptionService)
// Un programme se construit en brouillon (UE, matières), puis se publie : il est alors figé, et
// seuls ses étudiants inscrits peuvent rejoindre les classes qui lui sont rattachées.

export const Ue = z.object({
  id: z.string(),
  programmeId: z.string(),
  code: z.string(),
  intitule: z.string(),
  credits: z.number(),
  creeLe: z.string().optional()
});
export type Ue = z.infer<typeof Ue>;

export const Matiere = z.object({
  id: z.string(),
  ueId: z.string(),
  formateurId: z.string().nullable().optional(),
  intitule: z.string(),
  coefficient: z.number(),
  creeLe: z.string().optional()
});
export type Matiere = z.infer<typeof Matiere>;

export const EtatInscription = z.enum(["ACTIVE", "SUSPENDUE", "ANNULEE"]);
export type EtatInscription = z.infer<typeof EtatInscription>;
export const Inscription = z.object({
  id: z.string(),
  etudiantId: z.string(),
  programmeId: z.string(),
  dateInscription: z.string(),
  etat: EtatInscription,
  creeLe: z.string().optional()
});
export type Inscription = z.infer<typeof Inscription>;

const cheminProgramme = (programmeId: string) => `/api/campus/programmes/${encodeURIComponent(programmeId)}`;
/**
 * Matières d'une UE : /api/campus/ues/{ueId}/matieres, la route du code de M4
 * (ProgrammeController). Le contrat campus.yaml annonce /api/campus/programmes/ues/{ueId}/matieres,
 * qui n'existe pas : écart signalé à M4.
 */
const cheminMatieres = (ueId: string) => `/api/campus/ues/${encodeURIComponent(ueId)}/matieres`;

export function programme(programmeId: string) {
  return appelApi(cheminProgramme(programmeId), { schema: Programme, institution: true });
}

export function creerProgramme(corps: { intitule: string; annee: string }) {
  return appelApi("/api/campus/programmes", { methode: "POST", corps, schema: Programme, institution: true });
}

/**
 * POST /api/campus/programmes/{id}/nouvelle-version (campus.yaml, NouvelleVersionRequete) :
 * copie en brouillon d'un programme publié, avec ses UE et ses matières. Un champ absent reprend
 * la valeur du programme d'origine.
 */
export function nouvelleVersionProgramme(programmeId: string, corps: { intitule?: string; annee?: string }) {
  return appelApi(`${cheminProgramme(programmeId)}/nouvelle-version`, { methode: "POST", corps, schema: Programme, institution: true });
}

export function publierProgramme(programmeId: string) {
  return appelApi(`${cheminProgramme(programmeId)}/publication`, { methode: "PATCH", schema: Programme, institution: true });
}

export function uesDe(programmeId: string) {
  return appelApi(`${cheminProgramme(programmeId)}/ues`, { schema: z.array(Ue), institution: true });
}

export function ajouterUe(programmeId: string, corps: { code: string; intitule: string; credits: number }) {
  return appelApi(`${cheminProgramme(programmeId)}/ues`, { methode: "POST", corps, schema: Ue, institution: true });
}

export function matieresDe(ueId: string) {
  return appelApi(cheminMatieres(ueId), { schema: z.array(Matiere), institution: true });
}

export function ajouterMatiere(ueId: string, corps: { intitule: string; coefficient: number; formateurId?: string }) {
  return appelApi(cheminMatieres(ueId), { methode: "POST", corps, schema: Matiere, institution: true });
}

export function inscriptionsDe(programmeId: string) {
  return appelApi(`/api/campus/inscriptions/programmes/${encodeURIComponent(programmeId)}?page=0&taille=${TAILLE_LISTE}`, { schema: page(Inscription), institution: true });
}

export function inscrire(corps: { etudiantId: string; programmeId: string }) {
  return appelApi("/api/campus/inscriptions", { methode: "POST", corps, schema: Inscription, institution: true });
}

export function changerEtatInscription(inscriptionId: string, etat: EtatInscription) {
  return appelApi(`/api/campus/inscriptions/${encodeURIComponent(inscriptionId)}/etat`, { methode: "PATCH", corps: { etat }, schema: Inscription, institution: true });
}
