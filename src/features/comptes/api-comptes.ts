import { z } from "zod";
import { appelApi } from "@/api/serveur";

/** Client du contrat docs/contrats/comptes.yaml (module comptes de teaching-education-api, M2). */

export const DOCUMENT_POLITIQUE = "POLITIQUE_CONFIDENTIALITE";

const Politique = z.object({ version: z.string(), enVigueurDepuis: z.string() });
export const CompteReponse = z.object({
  id: z.string(),
  consentementRequis: z.boolean(),
  politiqueEnVigueur: Politique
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
