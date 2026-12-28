import { unstable_rethrow } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";
import { refusConnu, type RefusConnu } from "./regles";

export type Refus = RefusConnu | "nonAdministrateur" | "introuvable" | "indisponible";

/**
 * Traduit l'échec d'un appel en refus affichable : code métier connu (422, 409), sinon 403, 404 ou
 * indisponibilité. Relance d'abord la redirection de fermeture de session (compte supprimé ou
 * suspendu, voir appelApi), qu'il ne faut pas avaler.
 */
export function refusDe(e: unknown): Refus {
  unstable_rethrow(e);
  if (e instanceof ErreurAppelApi) {
    const connu = refusConnu(e.code);
    if (connu) return connu;
    if (e.status === 403) return "nonAdministrateur";
    if (e.status === 404) return "introuvable";
  }
  return "indisponible";
}
