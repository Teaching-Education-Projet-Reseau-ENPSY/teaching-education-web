import { ErreurAppelApi } from "@/api/erreurs";

/*
 * Fermeture de session imposée par notre API (règles pures, testées dans tests/unit/fermeture.test.ts).
 *
 * Le Kernel ne permet ni de supprimer un compte ni de fermer ses sessions : un jeton reste valide
 * jusqu'à son expiration. Notre API refuse donc toute requête d'un compte supprimé (403
 * COMPTE_SUPPRIME, module comptes, matrice K05c) ou suspendu (403 COMPTE_SUSPENDU, M9, CU51). Le
 * web ferme alors la session (cookies, Kernel, portail YowAuth) et explique pourquoi.
 */

export type MotifFermeture = "compte-supprime" | "compte-suspendu";

const PAR_CODE: Record<string, MotifFermeture> = {
  COMPTE_SUPPRIME: "compte-supprime",
  COMPTE_SUSPENDU: "compte-suspendu"
};

/** Motif de fermeture porté par une erreur de notre API, ou null pour toute autre erreur. */
export function motifFermeture(e: unknown): MotifFermeture | null {
  if (!(e instanceof ErreurAppelApi) || e.status !== 403) return null;
  return PAR_CODE[e.code] ?? null;
}

/** N'accepte que les motifs connus (paramètre d'adresse). */
export function motifSur(valeur: unknown): MotifFermeture | null {
  return Object.values(PAR_CODE).find(m => m === valeur) ?? null;
}

/**
 * Route serveur qui ferme la session (cookies, Kernel, portail). Elle revérifie le motif auprès de
 * l'API avant de fermer quoi que ce soit. Elle doit être atteinte par une VRAIE navigation du
 * navigateur : voir cheminFermeture.
 */
export const cheminSortie = (motif: MotifFermeture) => `/api/auth/sortie?motif=${motif}`;

/**
 * Page de passage, cible des redirections de appelApi et des Server Actions. Une Server Action
 * redirige par une navigation « douce » (RSC), qui ne sait pas suivre une route serveur renvoyant
 * vers le portail : la page /fermeture, elle, s'affiche dans tous les cas, puis lance une vraie
 * navigation vers cheminSortie.
 */
export const cheminFermeture = (motif: MotifFermeture) => `/fermeture?motif=${motif}`;

/** Page qui explique la fermeture (publique : la session n'existe plus). */
export const pageFermeture = (motif: MotifFermeture) => `/${motif}`;
