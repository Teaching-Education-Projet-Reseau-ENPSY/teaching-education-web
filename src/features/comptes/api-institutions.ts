import { z } from "zod";
import { appelApi } from "@/api/serveur";

/**
 * GET /api/institutions/{id} (contrat institutions.yaml, M3). Un administrateur reçoit le dossier
 * complet (avec organisationKernelId) ; les autres membres, le résumé (nom, code, badge).
 */
export const InstitutionVue = z.object({
  nom: z.string(),
  code: z.string(),
  badgeVerifie: z.boolean().optional(),
  organisationKernelId: z.string().nullable().optional()
});
export type InstitutionVue = z.infer<typeof InstitutionVue>;

/** `jeton` : au retour de YowAuth, la session n'est pas encore dans les cookies. */
export function institution(institutionId: string, jeton?: string) {
  return appelApi(`/api/institutions/${encodeURIComponent(institutionId)}`, { schema: InstitutionVue, jeton });
}
