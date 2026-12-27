import type { NouvelleRessource, TypeRessource } from "./api-campus";

// Sans dépendance au client serveur (api-campus importe next/headers) : testable seul.
const TYPES: readonly TypeRessource[] = ["FICHE_DE_COURS", "TD", "QUIZ"];
const estType = (v: unknown): v is TypeRessource => TYPES.includes(v as TypeRessource);

export type ErreurRessource = "titre" | "type" | "echeance";

const TITRE_MAX = 255; // CreerRessourceRequete.titre (campus.yaml)

/**
 * Lit le formulaire « Ajouter une ressource » et le met au format du contrat : titre (1 à 255
 * caractères), type parmi FICHE_DE_COURS, TD, QUIZ, échéance facultative au format AAAA-MM-JJ.
 * Rien n'est envoyé à l'API tant qu'un champ est invalide.
 */
export function lireNouvelleRessource(formulaire: FormData): { ressource: NouvelleRessource } | { erreurs: ErreurRessource[] } {
  const titre = String(formulaire.get("titre") ?? "").trim();
  const type = formulaire.get("type");
  const echeance = String(formulaire.get("echeance") ?? "").trim();
  const erreurs: ErreurRessource[] = [];
  if (!titre || titre.length > TITRE_MAX) erreurs.push("titre");
  if (!estType(type)) erreurs.push("type");
  if (echeance && !dateValide(echeance)) erreurs.push("echeance");
  if (erreurs.length > 0 || !estType(type)) return { erreurs };
  return { ressource: { titre, type, ...(echeance ? { echeance } : {}) } };
}

function dateValide(texte: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
  const d = new Date(`${texte}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(texte);
}

/** Nombre de membres par rôle, pour l'en-tête de la classe (sans identifiants : l'API ne donne pas les noms). */
export function compterMembres(membres: readonly { role: string }[]) {
  return {
    formateurs: membres.filter(m => m.role === "FORMATEUR").length,
    etudiants: membres.filter(m => m.role === "ETUDIANT").length
  };
}

export type ErreurClasse = "nom" | "anneeAcademique" | "programmeId";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Formulaire « Créer une classe » (CreerClasseRequete) : nom 1 à 255, année 1 à 50, programme facultatif. */
export function lireNouvelleClasse(formulaire: FormData):
  { classe: { nom: string; anneeAcademique: string; programmeId?: string } } | { erreurs: ErreurClasse[] } {
  const nom = String(formulaire.get("nom") ?? "").trim();
  const anneeAcademique = String(formulaire.get("anneeAcademique") ?? "").trim();
  const programmeId = String(formulaire.get("programmeId") ?? "").trim();
  const erreurs: ErreurClasse[] = [];
  if (!nom || nom.length > 255) erreurs.push("nom");
  if (!anneeAcademique || anneeAcademique.length > 50) erreurs.push("anneeAcademique");
  if (programmeId && !UUID.test(programmeId)) erreurs.push("programmeId");
  if (erreurs.length > 0) return { erreurs };
  return { classe: { nom, anneeAcademique, ...(programmeId ? { programmeId } : {}) } };
}

export type RoleMembre = "FORMATEUR" | "ETUDIANT" | "TUTEUR";
export const ROLES_MEMBRE: readonly RoleMembre[] = ["ETUDIANT", "FORMATEUR", "TUTEUR"];
export type ErreurMembre = "utilisateurId" | "role";

/** Formulaire « Ajouter un membre » (AjouterMembreRequete) : identifiant 1 à 64 caractères, rôle. */
export function lireNouveauMembre(formulaire: FormData):
  { membre: { utilisateurId: string; role: RoleMembre } } | { erreurs: ErreurMembre[] } {
  const utilisateurId = String(formulaire.get("utilisateurId") ?? "").trim();
  const role = formulaire.get("role");
  const estRole = (v: unknown): v is RoleMembre => ROLES_MEMBRE.includes(v as RoleMembre);
  const erreurs: ErreurMembre[] = [];
  if (!utilisateurId || utilisateurId.length > 64) erreurs.push("utilisateurId");
  if (!estRole(role)) erreurs.push("role");
  if (erreurs.length > 0 || !estRole(role)) return { erreurs };
  return { membre: { utilisateurId, role } };
}

/** Refus métier de l'ajout d'un membre ou de la création d'une classe (422, 409), à dire en clair. */
export const REFUS_CONNUS = [
  "UTILISATEUR_HORS_INSTITUTION", "ROLE_CAMPUS_INCOMPATIBLE", "ETUDIANT_NON_INSCRIT", "MEMBRE_EXISTANT",
  "CLASSE_ARCHIVEE", "PROGRAMME_INTROUVABLE", "PROGRAMME_NON_PUBLIE"
] as const;
export type RefusConnu = (typeof REFUS_CONNUS)[number];
export const refusConnu = (code: string): RefusConnu | null =>
  (REFUS_CONNUS as readonly string[]).includes(code) ? code as RefusConnu : null;
