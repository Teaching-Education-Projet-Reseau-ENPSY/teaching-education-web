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
  "CLASSE_ARCHIVEE", "PROGRAMME_INTROUVABLE", "PROGRAMME_NON_PUBLIE",
  // Programmes et inscriptions (ProgrammeService, InscriptionService)
  "PROGRAMME_DEJA_PUBLIE", "PROGRAMME_NON_MODIFIABLE", "FORMATEUR_INVALIDE", "ETUDIANT_HORS_INSTITUTION",
  "ROLE_ETUDIANT_REQUIS", "INSCRIPTION_EXISTANTE", "TRANSITION_INSCRIPTION_INVALIDE", "INSCRIPTION_MODIFIEE",
  // Inscription en double : INSCRIPTION_EXISTANTE (service) ou ETUDIANT_DEJA_INSCRIT (contrainte
  // uq_campus_inscription_active, deux demandes simultanées). Les deux sont gérés pour l'instant.
  "ETUDIANT_DEJA_INSCRIT",
  // Nouvelle version d'un programme (ProgrammeService.creerNouvelleVersion)
  "VERSION_RESERVEE_AU_PUBLIE", "VERSION_PROGRAMME_EXISTANTE"
] as const;
export type RefusConnu = (typeof REFUS_CONNUS)[number];
export const refusConnu = (code: string): RefusConnu | null =>
  (REFUS_CONNUS as readonly string[]).includes(code) ? code as RefusConnu : null;

// ------------------------------------------------------------------ programmes

const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim();

export type ErreurProgramme = "intitule" | "annee";
/** « Créer un programme » (CreerProgrammeRequete) : intitulé 1 à 255, année 1 à 50. */
export function lireNouveauProgramme(f: FormData): { programme: { intitule: string; annee: string } } | { erreurs: ErreurProgramme[] } {
  const intitule = texte(f, "intitule");
  const annee = texte(f, "annee");
  const erreurs: ErreurProgramme[] = [];
  if (!intitule || intitule.length > 255) erreurs.push("intitule");
  if (!annee || annee.length > 50) erreurs.push("annee");
  return erreurs.length > 0 ? { erreurs } : { programme: { intitule, annee } };
}

/**
 * « Nouvelle version » (NouvelleVersionRequete) : les deux champs sont facultatifs. Vide ou
 * identique au programme d'origine : le champ n'est pas envoyé, l'API reprend la valeur d'origine.
 */
export function lireNouvelleVersion(f: FormData, origine: { intitule: string; annee: string }):
  { corps: { intitule?: string; annee?: string } } | { erreurs: ErreurProgramme[] } {
  const intitule = texte(f, "intitule");
  const annee = texte(f, "annee");
  const erreurs: ErreurProgramme[] = [];
  if (intitule.length > 255) erreurs.push("intitule");
  if (annee.length > 50) erreurs.push("annee");
  if (erreurs.length > 0) return { erreurs };
  const corps: { intitule?: string; annee?: string } = {};
  if (intitule && intitule !== origine.intitule) corps.intitule = intitule;
  if (annee && annee !== origine.annee) corps.annee = annee;
  return { corps };
}

export type ErreurUe = "code" | "intitule" | "credits";
/** « Ajouter une UE » (CreerUeRequete) : code 1 à 50, intitulé 1 à 255, crédits entier ≥ 1. */
export function lireNouvelleUe(f: FormData): { ue: { code: string; intitule: string; credits: number } } | { erreurs: ErreurUe[] } {
  const code = texte(f, "code");
  const intitule = texte(f, "intitule");
  const credits = Number(texte(f, "credits"));
  const erreurs: ErreurUe[] = [];
  if (!code || code.length > 50) erreurs.push("code");
  if (!intitule || intitule.length > 255) erreurs.push("intitule");
  if (!texte(f, "credits") || !Number.isInteger(credits) || credits < 1) erreurs.push("credits");
  return erreurs.length > 0 ? { erreurs } : { ue: { code, intitule, credits } };
}

export type ErreurMatiere = "intitule" | "coefficient" | "formateurId";
/**
 * « Ajouter une matière » (CreerMatiereRequete) : intitulé 1 à 255, coefficient ≥ 0,01 (la virgule
 * française est acceptée), formateur facultatif (identifiant de 64 caractères au plus).
 */
export function lireNouvelleMatiere(f: FormData): { matiere: { intitule: string; coefficient: number; formateurId?: string } } | { erreurs: ErreurMatiere[] } {
  const intitule = texte(f, "intitule");
  const brut = texte(f, "coefficient").replace(",", ".");
  const coefficient = Number(brut);
  const formateurId = texte(f, "formateurId");
  const erreurs: ErreurMatiere[] = [];
  if (!intitule || intitule.length > 255) erreurs.push("intitule");
  if (!/^\d+(\.\d+)?$/.test(brut) || coefficient < 0.01) erreurs.push("coefficient");
  if (formateurId.length > 64) erreurs.push("formateurId");
  return erreurs.length > 0 ? { erreurs } : { matiere: { intitule, coefficient, ...(formateurId ? { formateurId } : {}) } };
}

export type EtatInscriptionCible = "ACTIVE" | "SUSPENDUE" | "ANNULEE";
/** Transitions permises (Inscription.changerEtat) : une inscription annulée est définitive. */
export function transitionsPermises(etat: EtatInscriptionCible): EtatInscriptionCible[] {
  return { ACTIVE: ["SUSPENDUE", "ANNULEE"], SUSPENDUE: ["ACTIVE", "ANNULEE"], ANNULEE: [] }[etat] as EtatInscriptionCible[];
}
