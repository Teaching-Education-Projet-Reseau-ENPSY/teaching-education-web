import { z } from "zod";

/** Format unique des erreurs de notre API (docs/CONVENTIONS.md §6 de teaching-education-api). */
export const ErreurApi = z.object({
  status: z.number(),
  code: z.string().optional(),
  message: z.string().optional(),
  details: z.record(z.string(), z.string()).nullable().optional(),
  correlationId: z.string().optional()
});
export type ErreurApi = z.infer<typeof ErreurApi>;

/** Erreur levée par les clients de l'API ; `code` est stable (ex. RESSOURCE_INTROUVABLE). */
export class ErreurAppelApi extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string,
    public readonly details?: Record<string, string> | null, public readonly correlationId?: string) {
    super(message);
  }
}

export async function lireErreur(reponse: Response): Promise<ErreurAppelApi> {
  const brut: unknown = await reponse.json().catch(() => null);
  const e = ErreurApi.safeParse(brut);
  if (e.success) return new ErreurAppelApi(reponse.status, e.data.code ?? "ERREUR", e.data.message ?? "", e.data.details, e.data.correlationId);
  return new ErreurAppelApi(reponse.status, reponse.status === 401 ? "NON_AUTHENTIFIE" : "ERREUR", "");
}
