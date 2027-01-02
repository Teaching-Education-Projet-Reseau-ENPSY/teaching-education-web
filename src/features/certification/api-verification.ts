import { z } from "zod";
import { appelApi } from "@/api/serveur";

/**
 * Vérification publique d'un document (certification.yaml, M6) : routes sans jeton. Un document
 * révoqué ne renvoie que son code, son type, sa date de révocation et l'émetteur.
 */
export const TypeDocument = z.enum(["ATTESTATION_SUIVI", "CERTIFICAT_REUSSITE"]);
export type TypeDocument = z.infer<typeof TypeDocument>;
export const EtatDocument = z.enum(["VALIDE", "REVOQUE"]);
export type EtatDocument = z.infer<typeof EtatDocument>;
export const EtatEmetteur = z.enum(["VERIFIEE", "SUSPENDUE", "REVOQUEE", "INCONNUE"]);

export const Verification = z.object({
  code: z.string(),
  type: TypeDocument,
  etat: EtatDocument,
  revoqueLe: z.string().nullable().optional(),
  titulaireNom: z.string().nullable().optional(),
  origineNom: z.string().nullable().optional(),
  formationTitre: z.string().nullable().optional(),
  coursId: z.string().nullable().optional(),
  version: z.number().nullable().optional(),
  moyenne: z.number().nullable().optional(),
  seuil: z.number().nullable().optional(),
  emisLe: z.string().nullable().optional(),
  institutionId: z.string(),
  etatEmetteur: EtatEmetteur,
  etatEmetteurALEmission: EtatEmetteur.nullable().optional(),
  integrite: z.enum(["INTACTE", "ALTEREE"]).nullable().optional(),
  empreinte: z.string().nullable().optional()
});
export type Verification = z.infer<typeof Verification>;

/** Chemin public d'un document ; `code` est déjà normalisé. */
export const cheminCertificat = (code: string) => `/api/public/certificats/${encodeURIComponent(code)}`;

export function verifierDocument(code: string) {
  return appelApi(cheminCertificat(code), { schema: Verification, anonyme: true });
}

export function comparerEmpreinte(code: string, empreinte: string) {
  return appelApi(`${cheminCertificat(code)}/empreinte`, {
    methode: "POST", corps: { empreinte }, schema: z.object({ concorde: z.boolean() }), anonyme: true
  });
}
