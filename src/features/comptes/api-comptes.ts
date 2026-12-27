import { z } from "zod";
import { appelApi } from "@/api/serveur";

/** Client du contrat docs/contrats/comptes.yaml (module comptes de teaching-education-api, M2). */

export const DOCUMENT_POLITIQUE = "POLITIQUE_CONFIDENTIALITE";
/** Confirmation exigée par POST /api/comptes/moi/suppression (schéma SupprimerCompteRequete). */
export const CONFIRMATION_SUPPRESSION = "SUPPRIMER";

const Politique = z.object({ version: z.string(), enVigueurDepuis: z.string() });

/** Schéma SuppressionReponse : EFFECTUEE, ou DIFFEREE tant qu'un versement est en cours (CU02, 3a1). */
export const SuppressionReponse = z.object({
  etat: z.enum(["EFFECTUEE", "DIFFEREE"]),
  motif: z.enum(["VERSEMENT_EN_COURS"]).nullable().optional(),
  demandeeLe: z.string(),
  effectueeLe: z.string().nullable().optional()
});
export type SuppressionReponse = z.infer<typeof SuppressionReponse>;

export const CompteReponse = z.object({
  id: z.string(),
  consentementRequis: z.boolean(),
  politiqueEnVigueur: Politique,
  /** Demande de suppression différée, s'il en existe une. */
  suppression: SuppressionReponse.nullable().optional()
});
export type CompteReponse = z.infer<typeof CompteReponse>;

const ConsentementReponse = z.object({ id: z.string(), document: z.string(), version: z.string(), accepteLe: z.string() });

/** GET /api/comptes/moi : données du compte public et état de son consentement. */
export function lireCompte(jeton?: string) {
  return appelApi("/api/comptes/moi", { schema: CompteReponse, jeton });
}

/** POST /api/comptes/moi/consentements (idempotent pour une même version). */
export function consentir(version: string, jeton?: string) {
  return appelApi("/api/comptes/moi/consentements", { methode: "POST", corps: { document: DOCUMENT_POLITIQUE, version }, schema: ConsentementReponse, jeton });
}

/**
 * POST /api/comptes/moi/suppression (CU02, 3a). 200 EFFECTUEE : le compte est supprimé, ses
 * jetons sont désormais refusés (403 COMPTE_SUPPRIME). 202 DIFFEREE : versement en cours.
 */
export function supprimerCompte() {
  return appelApi("/api/comptes/moi/suppression", { methode: "POST", corps: { confirmation: CONFIRMATION_SUPPRESSION }, schema: SuppressionReponse });
}

// ----- Export des données (CU02, étapes 3-4)

/** Schéma ExportReponse : EN_PREPARATION → PRET → EXPIRE ; ECHEC si la production échoue (à redemander). */
export const ExportReponse = z.object({
  id: z.string(),
  etat: z.enum(["EN_PREPARATION", "PRET", "ECHEC", "EXPIRE"]),
  demandeLe: z.string(),
  pretLe: z.string().nullable().optional(),
  disponibleJusquAu: z.string().nullable().optional(),
  tailleOctets: z.number().nullable().optional()
});
export type ExportReponse = z.infer<typeof ExportReponse>;

const PageExport = z.object({ elements: z.array(ExportReponse), total: z.number() });
const LienTelechargement = z.object({ url: z.string(), expireLe: z.string() });

/** GET /api/comptes/moi/exports : mes demandes, plus récentes d'abord. */
export function listerExports(taille = 5) {
  return appelApi(`/api/comptes/moi/exports?page=0&taille=${taille}`, { schema: PageExport });
}

/** POST /api/comptes/moi/exports : 202 EN_PREPARATION, ou 409 EXPORT_EN_COURS. */
export function demanderExport() {
  return appelApi("/api/comptes/moi/exports", { methode: "POST", schema: ExportReponse });
}

/**
 * GET /api/comptes/moi/exports/{id}/lien : lien signé de 15 minutes au plus. 409 EXPORT_NON_PRET
 * ou EXPORT_ECHEC, 410 EXPORT_EXPIRE.
 */
export function lienExport(exportId: string) {
  return appelApi(`/api/comptes/moi/exports/${encodeURIComponent(exportId)}/lien`, { schema: LienTelechargement });
}
