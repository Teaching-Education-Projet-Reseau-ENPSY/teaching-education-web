import { notFound, redirect, unstable_rethrow } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";

/** Refus communs à tous les écrans de M6 ; les codes métier s'y ajoutent, écran par écran. */
export type RefusGeneral = "session" | "nonAutorise" | "introuvable" | "invalide" | "indisponible";

/** Codes métier de l'édition d'un cours (catalogue.yaml) et du rattachement d'un fichier (M9). */
export const CODES_VENDEUR = [
  "VERSION_NON_MODIFIABLE", "TRANSITION_INTERDITE", "COURS_INCOMPLET", "VERSION_DEJA_EN_COURS", "VERSION_NON_PUBLIEE", "DIFFUSION_FIGEE",
  "TYPE_INCOMPATIBLE_AVEC_LE_CONTENU", "TROP_DE_SECTIONS", "TROP_D_UNITES", "FICHIER_REFUSE", "FICHIER_INVALIDE",
  "MODIFICATION_CONCURRENTE", "VERSION_DEJA_CREEE"
] as const;
export type RefusVendeur = (typeof CODES_VENDEUR)[number] | RefusGeneral;

/**
 * Traduit l'échec d'un appel en refus affichable : code métier connu de l'écran, sinon le statut.
 * Relance d'abord les signaux de Next (redirection de fermeture de session, voir appelApi).
 */
export function refusParmi<T extends string>(e: unknown, codes: readonly T[]): T | RefusGeneral {
  unstable_rethrow(e);
  if (!(e instanceof ErreurAppelApi)) return "indisponible";
  const connu = codes.find(x => x === e.code);
  if (connu) return connu;
  return e.status === 401 ? "session" : e.status === 403 ? "nonAutorise" : e.status === 404 ? "introuvable" : e.status === 400 ? "invalide" : "indisponible";
}

/** Lecture d'une page privée : session expirée vers la connexion, élément absent vers la page 404. */
export async function lirePage<T>(adresse: string, lecture: Promise<T>): Promise<T> {
  try {
    return await lecture;
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi) {
      if (e.status === 401) redirect(`/connexion?suite=${encodeURIComponent(adresse)}`);
      if (e.status === 404 || e.status === 400) notFound();
    }
    throw e;
  }
}
