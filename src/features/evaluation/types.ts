export type StatutDevoir = "BROUILLON" | "PUBLIE" | "FERME";
export type StatutDepot = "SOUMIS" | "EN_RETARD" | "CORRIGE";
export type TypeEvaluation = "CONTROLE" | "EXAMEN" | "TP" | "QUIZ" | "RATTRAPAGE";
export type StatutEvaluation = "BROUILLON" | "PUBLIEE" | "CLOTUREE";
export type StatutNote = "BROUILLON" | "PUBLIEE" | "CORRIGEE";
export type TypeAbsence = "AUCUNE" | "JUSTIFIEE" | "NON_JUSTIFIEE";
export type DecisionResultat = "VALIDE" | "AJOURNE" | "RATTRAPAGE" | "NON_CLOTURE";

export interface PageReponse<T> {
  contenu: T[];
  page: number;
  taille: number;
  totalElements: number;
  totalPages: number;
}

export interface Devoir {
  id: string;
  institutionId: string;
  classeId: string;
  matiereId: string;
  titre: string;
  consignes?: string | null;
  dateOuverture?: string | null;
  dateLimite?: string | null;
  statut: StatutDevoir;
  creeLe: string;
}

export interface Depot {
  id: string;
  institutionId: string;
  devoirId: string;
  etudiantId: string;
  numeroTentative: number;
  estCourant: boolean;
  fichierId?: string | null;
  texte?: string | null;
  statut: StatutDepot;
  enRetard: boolean;
  note?: number | null;
  commentaireCorrection?: string | null;
  soumisLe: string;
  corrigeLe?: string | null;
}

export interface SoumettreDepotRequete {
  fichierId?: string;
  texte?: string;
}

export interface CorrigerDepotRequete {
  note: number;
  commentaire?: string;
}

export interface Evaluation {
  id: string;
  institutionId: string;
  classeId: string;
  matiereId: string;
  titre: string;
  type: TypeEvaluation;
  coefficient: number;
  noteMaximale: number;
  statut: StatutEvaluation;
  nombreMaximalTentatives: number;
  dateOuverture?: string | null;
  dateLimite?: string | null;
}

export interface Note {
  id: string;
  institutionId: string;
  evaluationId: string;
  etudiantId: string;
  valeur?: number | null;
  absence: TypeAbsence;
  statut: StatutNote;
  commentaire?: string | null;
  motifCorrection?: string | null;
  saisieLe: string;
  publieeLe?: string | null;
}

export interface SaisirNoteRequete {
  etudiantId: string;
  valeur?: number | null;
  absence: TypeAbsence;
  commentaire?: string;
}

export interface CorrigerNoteRequete {
  nouvelleValeur: number;
  motif: string;
}

export interface HistoriqueNote {
  id: string;
  noteId: string;
  ancienneValeur?: number | null;
  nouvelleValeur?: number | null;
  motif: string;
  modifiePar: string;
  modifieLe: string;
}

export interface ResultatMatiere {
  matiereId: string;
  code: string;
  nom: string;
  moyenne?: number | null;
  coefficient: number;
}

export interface ResultatUe {
  ueId: string;
  code: string;
  nom: string;
  moyenne?: number | null;
  credits: number;
  validee: boolean;
  matieres: ResultatMatiere[];
}

export interface ResultatSemestre {
  id: string;
  institutionId: string;
  semestreId: string;
  etudiantId: string;
  moyenneGenerale?: number | null;
  creditsObtenus: number;
  creditsTotaux: number;
  decision: DecisionResultat;
  calculeLe: string;
  ues: ResultatUe[];
}

export interface Bulletin {
  id: string;
  institutionId: string;
  semestreId: string;
  etudiantId: string;
  resultatId: string;
  fichierId?: string | null;
  genereLe: string;
}

export interface LienTelechargementBulletin {
  url: string;
  expireLe?: string | null;
}

export interface ReglementNotes {
  id: string;
  institutionId: string;
  programmeVersionId: string;
  version: number;
  notePassage: number;
  noteEliminatoire?: number | null;
  compensationActive: boolean;
  regleRattrapage?: string | null;
  creeLe: string;
}

export interface CreerReglementNotesRequete {
  programmeVersionId: string;
  notePassage: number;
  noteEliminatoire?: number | null;
  compensationActive: boolean;
  regleRattrapage?: string;
}
